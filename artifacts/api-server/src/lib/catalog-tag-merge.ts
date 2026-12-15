/**
 * Plans a clean-up of the tags across the whole catalog so entries share more of them:
 *
 * 1. Near-duplicates merge into one tag: case, punctuation, plurals, accents, "&" vs
 *    "and" and word order ("paper goods" / "Paper-Goods" / "goods, paper").
 *    Years merge into their decade ("1953" → "1950s").
 * 2. Compound tags split into tags other entries already use
 *    ("stationery and paper goods" → "stationery" + "paper goods").
 * 3. One-off tags (used by a single entry) fold into a broader shared tag whose words
 *    they contain ("vintage matchbook covers" → "matchbook covers"); in the descriptive
 *    groups (topic, medium, format) a one-off with nothing to fold into is dropped.
 *    Names and labels (era, place, creator, source type, collection type) are never
 *    dropped, only merged. The `source:` group (the website's address) is left alone.
 */

export const mergeableGroups = ["topic", "medium", "format", "era", "place", "creator", "source-type", "collection-type"] as const;
export type MergeableGroup = (typeof mergeableGroups)[number];
const droppableGroups = new Set<MergeableGroup>(["topic", "medium", "format"]);

const listColumns = { topic: "topics", medium: "mediums", format: "formats", era: "periods", place: "places", creator: "creators" } as const;
const singleColumns = { "source-type": "sourceType", "collection-type": "collectionType" } as const;

export type TagMergeRow = {
  id: number;
  title: string;
  tags: string[];
  topics: string[];
  mediums: string[];
  formats: string[];
  periods: string[];
  places: string[];
  creators: string[];
  sourceType: string | null;
  collectionType: string | null;
};

export type TagMergeOptions = { keepOneOffs?: boolean; slug: (value: string) => string };

export type TagMergeAction =
  | { kind: "merge"; group: MergeableGroup; from: string[]; to: string; entries: number }
  | { kind: "split"; group: MergeableGroup; from: string; to: string[]; entries: number }
  | { kind: "fold"; group: MergeableGroup; from: string; to: string }
  | { kind: "drop"; group: MergeableGroup; from: string };

export type TagMergePlan = {
  updates: Array<{ row: TagMergeRow; next: TagMergeRow; changes: string[] }>;
  actions: TagMergeAction[];
  before: Record<MergeableGroup, number>;
  after: Record<MergeableGroup, number>;
};

const stopWords = new Set(["and", "of", "the", "a", "an", "for", "in", "on", "with", "to"]);

function singular(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(ss|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Words that identify a tag, ignoring case, punctuation, plurals, accents and order. */
export function tagWords(value: string): string[] {
  return value
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((word) => word && !stopWords.has(word))
    .map(singular);
}

function keyOf(group: MergeableGroup, value: string): string {
  if (group === "era") {
    const year = value.trim().match(/^(?:c\.?\s*|circa\s+)?(1[0-9]|20)(\d)\d$/i);
    if (year) return `${year[1]}${year[2]}0s`;
    const decade = value.trim().match(/^(?:the\s+)?(1[0-9]|20)(\d)0['’]?s$/i);
    if (decade) return `${decade[1]}${decade[2]}0s`;
  }
  return [...new Set(tagWords(value))].sort().join(" ");
}

function splitParts(value: string): string[] {
  const parts = value.split(/\s*(?:,|&|\+|\/|\band\b)\s*/i).map((part) => part.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [];
}

function tagValueOf(tag: string, group: string): string | null {
  return tag.startsWith(`${group}:`) ? tag.slice(group.length + 1).replaceAll("-", " ") : null;
}

function valuesFor(row: TagMergeRow, group: MergeableGroup): { fromColumn: string[]; fromTags: string[] } {
  const fromColumn = group in listColumns
    ? row[listColumns[group as keyof typeof listColumns]]
    : [row[singleColumns[group as keyof typeof singleColumns]]].filter((value): value is string => Boolean(value?.trim()));
  const fromTags = row.tags.map((tag) => tagValueOf(tag, group)).filter((value): value is string => Boolean(value));
  return { fromColumn, fromTags };
}

export function planTagMerge(rows: TagMergeRow[], options: TagMergeOptions): TagMergePlan {
  const actions: TagMergeAction[] = [];
  const before = {} as Record<MergeableGroup, number>;
  const after = {} as Record<MergeableGroup, number>;
  /** group → original key → final keys */
  const mapping = new Map<MergeableGroup, Map<string, string[]>>();
  /** group → final key → display text */
  const display = new Map<MergeableGroup, Map<string, string>>();

  for (const group of mergeableGroups) {
    // Josie chose to retain detailed source and collection types. Keep their
    // tag values exactly as stored instead of merging similar labels.
    if (group === "source-type" || group === "collection-type") {
      before[group] = new Set(rows.flatMap((row) => row.tags.filter((tag) => tag.startsWith(`${group}:`)))).size;
      after[group] = before[group];
      mapping.set(group, new Map());
      display.set(group, new Map());
      continue;
    }
    // Gather every form of every value, and which entries use it.
    const forms = new Map<string, Map<string, number>>();
    const users = new Map<string, Set<number>>();
    const formUsers = new Map<string, Map<string, Set<number>>>();
    for (const row of rows) {
      const { fromColumn, fromTags } = valuesFor(row, group);
      for (const [value, weight] of [...fromColumn.map((v) => [v, 2] as const), ...fromTags.map((v) => [v, 1] as const)]) {
        const key = keyOf(group, value);
        if (!key) continue;
        const counter = forms.get(key) ?? new Map<string, number>();
        counter.set(value.trim(), (counter.get(value.trim()) ?? 0) + weight);
        forms.set(key, counter);
        (users.get(key) ?? users.set(key, new Set()).get(key)!).add(row.id);
        const perForm = formUsers.get(key) ?? formUsers.set(key, new Map()).get(key)!;
        (perForm.get(options.slug(value)) ?? perForm.set(options.slug(value), new Set()).get(options.slug(value))!).add(row.id);
      }
    }
    before[group] = new Set(rows.flatMap((row) => row.tags.filter((tag) => tag.startsWith(`${group}:`)))).size;

    const groupMap = new Map<string, string[]>();
    for (const key of forms.keys()) groupMap.set(key, [key]);

    // Compound tags → parts that other entries already use.
    for (const [key, counter] of forms) {
      const sample = [...counter.keys()].sort((a, b) => b.length - a.length)[0];
      const parts = splitParts(sample).map((part) => keyOf(group, part)).filter(Boolean);
      if (!parts.length || parts.some((part) => part === key)) continue;
      const usedElsewhere = (part: string) => [...(users.get(part) ?? [])].some((id) => !users.get(key)!.has(id)) || (users.get(part)?.size ?? 0) >= 2;
      if (parts.every((part) => users.has(part) && usedElsewhere(part))) groupMap.set(key, [...new Set(parts)]);
    }

    // Count entries per final key.
    const finalUsers = new Map<string, Set<number>>();
    for (const [key, targets] of groupMap) for (const target of targets) {
      const set = finalUsers.get(target) ?? new Set<number>();
      for (const id of users.get(key) ?? []) set.add(id);
      finalUsers.set(target, set);
    }

    // One-offs fold into the most specific shared tag they contain.
    const shared = [...finalUsers].filter(([, ids]) => ids.size >= 2).map(([key]) => key);
    for (const [key, targets] of groupMap) {
      if (targets.length !== 1 || targets[0] !== key || (finalUsers.get(key)?.size ?? 0) !== 1) continue;
      const words = new Set(key.split(" "));
      const candidates = shared
        .filter((other) => other !== key && other.split(" ").every((word) => words.has(word)))
        .sort((a, b) => b.split(" ").length - a.split(" ").length || (finalUsers.get(b)!.size - finalUsers.get(a)!.size));
      if (candidates.length && group !== "creator" && group !== "place") groupMap.set(key, [candidates[0]]);
      else if (!options.keepOneOffs && droppableGroups.has(group)) groupMap.set(key, []);
    }

    // Display text: the spelling most entries use; ties go to the comma-free, fuller
    // (usually plural) form. Capitalised column text beats a tag's lowercase slug.
    const groupDisplay = new Map<string, string>();
    const pick = (key: string) => {
      if (groupDisplay.has(key)) return groupDisplay.get(key)!;
      if (group === "era" && /^\d{3}0s$/.test(key)) { groupDisplay.set(key, key); return key; }
      const bySlug = new Map<string, { entries: number; forms: string[] }>();
      for (const [form] of forms.get(key) ?? []) {
        const formSlug = options.slug(form);
        const entry = bySlug.get(formSlug) ?? { entries: 0, forms: [] };
        entry.forms.push(form);
        bySlug.set(formSlug, entry);
      }
      for (const [formSlug, entry] of bySlug) entry.entries = formUsers.get(key)?.get(formSlug)?.size ?? 0;
      const ranked = [...bySlug].sort(([aSlug, a], [bSlug, b]) =>
        b.entries - a.entries
        || Number(a.forms.some((f) => f.includes(","))) - Number(b.forms.some((f) => f.includes(",")))
        || bSlug.length - aSlug.length
        || aSlug.localeCompare(bSlug));
      const winner = ranked[0]?.[1].forms ?? [key];
      const text = winner.find((form) => /[A-Z]/.test(form)) ?? winner.find((form) => /\s/.test(form)) ?? winner[0];
      groupDisplay.set(key, text);
      return text;
    };

    // Record what happens, for the preview.
    const mergedInto = new Map<string, string[]>();
    for (const [key, targets] of groupMap) {
      if (targets.length === 1 && targets[0] === key) {
        const variants = [...(forms.get(key)?.keys() ?? [])];
        const distinct = new Set(variants.map((variant) => options.slug(variant)));
        if (distinct.size > 1 || (group === "era" && !distinct.has(options.slug(pick(key))))) mergedInto.set(key, variants);
        continue;
      }
      const label = pick(key);
      if (targets.length === 0) actions.push({ kind: "drop", group, from: label });
      else if (targets.length > 1) actions.push({ kind: "split", group, from: label, to: targets.map(pick), entries: users.get(key)!.size });
      else actions.push({ kind: "fold", group, from: label, to: pick(targets[0]) });
    }
    for (const [key, variants] of mergedInto) actions.push({ kind: "merge", group, from: variants, to: pick(key), entries: users.get(key)!.size });

    mapping.set(group, groupMap);
    display.set(group, groupDisplay);
    for (const key of groupMap.keys()) pick(key);
  }

  const translate = (group: MergeableGroup, value: string): string[] => {
    const key = keyOf(group, value);
    const targets = mapping.get(group)?.get(key) ?? [key];
    // A value that only differs in capitalisation is left as written.
    return targets.map((target) => {
      const text = display.get(group)?.get(target) ?? value;
      return text.toLowerCase() === value.trim().toLowerCase() ? value.trim() : text;
    });
  };
  const dedupe = (values: string[]) => {
    const seen = new Set<string>();
    return values.filter((value) => {
      const lower = value.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
  };

  const updates: TagMergePlan["updates"] = [];
  for (const row of rows) {
    const next: TagMergeRow = { ...row };
    for (const [group, column] of Object.entries(listColumns) as Array<[MergeableGroup, (typeof listColumns)[keyof typeof listColumns]]>) {
      next[column] = dedupe(row[column].flatMap((value) => translate(group, value)));
    }
    for (const [group, column] of Object.entries(singleColumns) as Array<[MergeableGroup, "sourceType" | "collectionType"]>) {
      const value = row[column];
      next[column] = value?.trim() ? translate(group, value)[0] ?? null : value;
    }
    const tags: string[] = [];
    for (const tag of row.tags) {
      const group = mergeableGroups.find((candidate) => tag.startsWith(`${candidate}:`));
      if (!group) { tags.push(tag); continue; }
      if (group === "source-type" || group === "collection-type") { tags.push(tag); continue; }
      for (const value of translate(group, tagValueOf(tag, group)!)) tags.push(`${group}:${options.slug(value)}`);
    }
    next.tags = [...new Set(tags)];

    const changes: string[] = [];
    const removed = row.tags.filter((tag) => !next.tags.includes(tag));
    const added = next.tags.filter((tag) => !row.tags.includes(tag));
    if (removed.length || added.length) changes.push(`tags ${removed.map((tag) => `-${tag}`).concat(added.map((tag) => `+${tag}`)).join(" ")}`);
    for (const column of ["topics", "mediums", "formats", "periods", "places", "creators", "sourceType", "collectionType"] as const) {
      if (JSON.stringify(row[column]) !== JSON.stringify(next[column])) changes.push(column);
    }
    if (changes.length) updates.push({ row, next, changes });
  }

  const nextById = new Map(updates.map((update) => [update.row.id, update.next]));
  for (const group of mergeableGroups) {
    after[group] = new Set(rows.flatMap((row) => (nextById.get(row.id) ?? row).tags.filter((tag) => tag.startsWith(`${group}:`)))).size;
  }
  return { updates, actions, before, after };
}
