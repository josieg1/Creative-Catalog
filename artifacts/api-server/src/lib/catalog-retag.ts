import { defaultCatalogTags } from "./catalog-tags";
import { canonicalCatalogValues, inferCatalogTopics, isApprovedCatalogValue } from "./catalog-vocabulary";
import { catalogValueDecision } from "./catalog-value-review";
import { slug } from "./catalog-facets";
import { trimDescriptionFiller } from "./catalog-descriptions";

export type CatalogRetagRow = {
  id: number;
  title: string;
  sourceUrl: string;
  category: string;
  description: string | null;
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

export type CatalogRetagPlan = {
  updates: Array<{ row: CatalogRetagRow; next: CatalogRetagRow; changes: string[] }>;
  nearDuplicates: Array<{ group: "place" | "creator"; values: string[] }>;
  unmappedValues: Array<{ group: "topic" | "medium" | "format"; value: string; entries: number }>;
  reviewedKeepValues: Array<{ group: "topic" | "medium" | "format"; value: string; entries: number }>;
  before: Record<string, number>;
  after: Record<string, number>;
};

const facetGroups = ["topic", "medium", "format", "era", "place", "creator"] as const;
type FacetGroup = (typeof facetGroups)[number];

function isArenaUrl(sourceUrl: string): boolean {
  try {
    return /(^|\.)are\.na$/i.test(new URL(sourceUrl).hostname);
  } catch {
    return false;
  }
}

function arenaAddressText(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    if (!/(^|\.)are\.na$/i.test(url.hostname)) return "";
    const last = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
    return decodeURIComponent(last).replace(/-[a-z0-9]{5,8}$/i, "").replace(/[-_]+/g, " ");
  } catch {
    return "";
  }
}

function readableTagValue(value: string): string {
  return value
    .replace(/--+/g, "-")
    .replace(/-/g, " ")
    .replace(/\b3d\b/gi, "3D")
    .replace(/\bare na\b/gi, "Are.na")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function splitTag(tag: string): [string, string] | null {
  const colon = tag.indexOf(":");
  if (colon <= 0 || colon === tag.length - 1) return null;
  return [tag.slice(0, colon), tag.slice(colon + 1)];
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const clean = value.trim().replace(/\s+/g, " ");
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map((value) => value.trim().replace(/\s+/g, " "));
}

function uniqueExact(values: string[]): string[] {
  return [...new Set(values.filter((value) => value.trim()))];
}

function safeDescriptionEvidence(description: string | null): string {
  const cleaned = trimDescriptionFiller(description);
  return cleaned.reviewReasons.some((reason) => reason.startsWith("Ambiguous:"))
    ? ""
    : cleaned.description ?? "";
}

function canonicalEra(raw: string): string[] {
  const value = raw.trim();
  const year = value.match(/^(?:c\.?\s*|circa\s+)?((?:18|19|20)\d)(\d)$/i);
  if (year) return [`${year[1]}0s`];
  const decade = value.match(/^(?:the\s+)?((?:18|19|20)\d)0['’]?s$/i);
  if (decade) return [`${decade[1]}0s`];
  return [value];
}

function valuesFromTags(row: CatalogRetagRow, group: FacetGroup): string[] {
  const facetValues = group === "topic" ? row.topics :
    group === "medium" ? row.mediums :
      group === "format" ? row.formats :
        group === "era" ? row.periods : [];
  const facetSlugs = new Set(facetValues.map(slug));
  return row.tags.flatMap((tag) => {
    const split = splitTag(tag);
    if (!split || split[0] !== group) return [];
    if (facetSlugs.has(split[1])) return [];
    return [readableTagValue(split[1])];
  });
}

function identityValues(row: CatalogRetagRow, group: "place" | "creator"): string[] {
  const columnValues = group === "place" ? row.places : row.creators;
  const existingSlugs = new Set(columnValues.map(slug));
  const missingTagValues = row.tags.flatMap((tag) => {
    const split = splitTag(tag);
    if (!split || split[0] !== group || existingSlugs.has(split[1])) return [];
    return [readableTagValue(split[1])];
  });
  return uniqueExact([...columnValues, ...missingTagValues]);
}

function canonicalValues(group: FacetGroup, values: string[]): string[] {
  return unique(values.flatMap((value) => {
    if (group === "era") return canonicalEra(value);
    if (group === "place" || group === "creator") return [value];
    return canonicalCatalogValues(group, value);
  }));
}

function possibleNearDuplicates(rows: CatalogRetagRow[], group: "place" | "creator"): CatalogRetagPlan["nearDuplicates"] {
  const values = uniqueExact(rows.flatMap((row) => group === "place" ? row.places : row.creators));
  const tokens = (value: string) => new Set(value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean));
  const clusters: string[][] = [];
  for (const value of values) {
    const candidate = tokens(value);
    if (!candidate.size) continue;
    const match = clusters.find((cluster) => cluster.some((other) => {
      const otherTokens = tokens(other);
      const overlap = [...candidate].filter((token) => otherTokens.has(token)).length;
      const smaller = Math.min(candidate.size, otherTokens.size);
      return overlap === candidate.size && overlap === otherTokens.size
        || smaller > 1 && overlap / smaller >= 0.75;
    }));
    if (match) match.push(value);
    else clusters.push([value]);
  }
  return clusters.filter((matches) => matches.length > 1).map((matches) => ({ group, values: matches }));
}

function makeTags(next: CatalogRetagRow, existingTags: string[]): string[] {
  const preserved = existingTags.flatMap((tag) => {
    const split = splitTag(tag);
    return split && ![
      "topic", "medium", "format", "era", "place", "creator",
      "source", "source-type", "collection-type",
    ].includes(split[0]) ? [tag] : [];
  });
  const sourceTags = existingTags.flatMap((tag) => {
    const split = splitTag(tag);
    return split?.[0] === "source" ? [`source:${slug(readableTagValue(split[1]))}`] : [];
  });
  const derivedSource = defaultCatalogTags(next.category, next.sourceUrl).find((tag) => tag.startsWith("source:"));
  const tags = [
    ...next.topics.map((value) => `topic:${slug(value)}`),
    ...next.mediums.map((value) => `medium:${slug(value)}`),
    ...next.formats.map((value) => `format:${slug(value)}`),
    ...next.periods.map((value) => `era:${slug(value)}`),
    ...next.places.map((value) => `place:${slug(value)}`),
    ...next.creators.map((value) => `creator:${slug(value)}`),
    ...(next.sourceType ? [`source-type:${slug(next.sourceType)}`] : []),
    ...(next.collectionType ? [`collection-type:${slug(next.collectionType)}`] : []),
    ...(sourceTags.length ? sourceTags : derivedSource ? [derivedSource] : []),
    ...preserved,
  ];
  return [...new Set(tags)];
}

function facetDistinct(rows: CatalogRetagRow[], group: FacetGroup): number {
  return new Set(rows.flatMap((row) => group === "topic" ? row.topics :
    group === "medium" ? row.mediums :
      group === "format" ? row.formats :
        group === "era" ? row.periods :
          group === "place" ? row.places : row.creators)).size;
}

function tagDistinct(rows: CatalogRetagRow[], group: FacetGroup): number {
  return new Set(rows.flatMap((row) => row.tags.filter((tag) => tag.startsWith(`${group}:`)))).size;
}

/**
 * Plans catalog-wide canonicalization. It never writes data; every update keeps
 * both the proposed facet values and corresponding tags together.
 */
export function planCatalogRetag(rows: CatalogRetagRow[]): CatalogRetagPlan {
  const before: Record<string, number> = {};
  const after: Record<string, number> = {};
  for (const group of facetGroups) {
    before[`${group}:tags`] = tagDistinct(rows, group);
    before[`${group}:facets`] = facetDistinct(rows, group);
  }

  const updates: CatalogRetagPlan["updates"] = [];
  for (const row of rows) {
    const next = { ...row };
    const originalTopicValues = unique([...row.topics, ...valuesFromTags(row, "topic")]);
    if (isArenaUrl(row.sourceUrl)) {
      const cleanDescription = safeDescriptionEvidence(row.description);
      const evidence = [row.title, arenaAddressText(row.sourceUrl), cleanDescription].join(" ");
      next.topics = inferCatalogTopics(evidence);
    } else {
      next.topics = canonicalValues("topic", [
        ...originalTopicValues,
        ...inferCatalogTopics([row.title, row.sourceUrl, safeDescriptionEvidence(row.description)].join(" ")),
      ]);
    }
    next.mediums = canonicalValues("medium", [...row.mediums, ...valuesFromTags(row, "medium")]);
    next.formats = canonicalValues("format", [
      ...row.formats,
      ...valuesFromTags(row, "format"),
      ...(isArenaUrl(row.sourceUrl) ? ["Are.na channel"] : []),
    ]);
    next.periods = canonicalValues("era", [...row.periods, ...valuesFromTags(row, "era")]);
    next.places = identityValues(row, "place");
    next.creators = identityValues(row, "creator");

    const sourceTypeTag = row.tags.find((tag) => tag.startsWith("source-type:"));
    const collectionTypeTag = row.tags.find((tag) => tag.startsWith("collection-type:"));
    if (!next.sourceType && sourceTypeTag) next.sourceType = readableTagValue(sourceTypeTag.slice("source-type:".length));
    if (!next.collectionType && collectionTypeTag) next.collectionType = readableTagValue(collectionTypeTag.slice("collection-type:".length));
    next.tags = makeTags(next, row.tags);

    const changes: string[] = [];
    if (JSON.stringify(row.tags) !== JSON.stringify(next.tags)) changes.push("tags");
    for (const key of ["topics", "mediums", "formats", "periods", "places", "creators", "sourceType", "collectionType"] as const) {
      if (JSON.stringify(row[key]) !== JSON.stringify(next[key])) changes.push(key);
    }
    if (changes.length) updates.push({ row, next, changes });
  }

  const updatedById = new Map(updates.map(({ row, next }) => [row.id, next]));
  const finalRows = rows.map((row) => updatedById.get(row.id) ?? row);
  for (const group of facetGroups) {
    after[`${group}:tags`] = tagDistinct(finalRows, group);
    after[`${group}:facets`] = facetDistinct(finalRows, group);
  }
  const nearDuplicates = [
    ...possibleNearDuplicates(finalRows, "place"),
    ...possibleNearDuplicates(finalRows, "creator"),
  ];
  const unmappedCounts = new Map<string, Set<number>>();
  const reviewedKeepCounts = new Map<string, Set<number>>();
  const reviewedKeepLabels = new Map<string, { group: "topic" | "medium" | "format"; value: string }>();
  for (const row of finalRows) {
    for (const [group, values] of [
      ["topic", row.topics],
      ["medium", row.mediums],
      ["format", row.formats],
    ] as const) {
      for (const value of values) {
        if (isApprovedCatalogValue(group, value)) continue;
        const key = `${group}\u0000${value}`;
        if (catalogValueDecision(group, value)?.decision === "keep") {
          const ids = reviewedKeepCounts.get(key) ?? new Set<number>();
          ids.add(row.id);
          reviewedKeepCounts.set(key, ids);
          reviewedKeepLabels.set(key, { group, value });
          continue;
        }
        const ids = unmappedCounts.get(key) ?? new Set<number>();
        ids.add(row.id);
        unmappedCounts.set(key, ids);
      }
    }
  }
  const unmappedValues = [...unmappedCounts].map(([key, ids]) => {
    const [group, value] = key.split("\u0000") as ["topic" | "medium" | "format", string];
    return { group, value, entries: ids.size };
  }).sort((a, b) => a.group.localeCompare(b.group) || b.entries - a.entries || a.value.localeCompare(b.value));
  const reviewedKeepValues = [...reviewedKeepCounts].map(([key, ids]) => ({
    ...reviewedKeepLabels.get(key)!,
    entries: ids.size,
  })).sort((a, b) => a.group.localeCompare(b.group) || b.entries - a.entries || a.value.localeCompare(b.value));
  return { updates, nearDuplicates, unmappedValues, reviewedKeepValues, before, after };
}
