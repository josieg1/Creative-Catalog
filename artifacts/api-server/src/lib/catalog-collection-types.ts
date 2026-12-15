/**
 * A short, shared vocabulary for "collection type", so entries relate to each other
 * instead of each shelf getting its own one-off value ("Posters collection",
 * "Typography collection", "Website gallery", "Photo gallery"…).
 */
export const collectionTypes = [
  "Archive",
  "Collection",
  "Index",
  "Directory",
  "Gallery",
  "Moodboard",
  "Library",
  "Publication",
  "Portfolio",
  "Tool",
  "Shop",
] as const;

export type CollectionType = (typeof collectionTypes)[number];

/** First match wins, so the more specific kinds come first. */
const keywordRules: Array<{ type: CollectionType; test: RegExp }> = [
  { type: "Tool", test: /\b(tools?|generators?|editors?|software|plugins?|utility|utilities)\b/i },
  { type: "Moodboard", test: /\b(are\.?na|channels?|mood ?boards?|scrapbooks?|tumblr)\b/i },
  { type: "Directory", test: /\b(director(y|ies)|blog ?rolls?|link ?lists?|lists? of|links|webrings?|bookmarks)\b/i },
  { type: "Index", test: /\b(index(es)?|indices|databases?|catalogu?es?|catalogs?|search(able)?|references?|registers?|encyclopa?edias?|wikis?)\b/i },
  { type: "Archive", test: /\b(archives?|archival|heritage|historic(al)?|histor(y|ies)|museums?|digiti[sz]ed)\b/i },
  { type: "Library", test: /\b(librar(y|ies)|reading rooms?)\b/i },
  { type: "Gallery", test: /\b(galler(y|ies)|showcases?|inspiration|exhibitions?)\b/i },
  { type: "Publication", test: /\b(blogs?|magazines?|journals?|publications?|newsletters?|zines?|editorial|podcasts?|essays?)\b/i },
  { type: "Portfolio", test: /\b(portfolios?|studios?|foundr(y|ies)|agenc(y|ies)|practice|artists?)\b/i },
  { type: "Shop", test: /\b(shops?|stores?|marketplaces?|sellers?)\b/i },
  { type: "Collection", test: /\b(collections?|holdings|sets?|series|selections?)\b/i },
];

/** When the value itself says nothing useful, the shelf decides. */
const categoryFallback: Record<string, CollectionType> = {
  "Tools": "Tool",
  "Creative Tools": "Tool",
  "Website Inspiration": "Gallery",
  "Moodboards/Directories": "Moodboard",
  "Blog Roll": "Directory",
  "Studios": "Portfolio",
  "Font Foundries": "Portfolio",
  "Compilations": "Index",
  "Moving Image": "Archive",
  "Exhibitions": "Gallery",
};

export function matchCollectionType(value: string | null | undefined): CollectionType | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  const exact = collectionTypes.find((type) => type.toLowerCase() === text.toLowerCase());
  if (exact) return exact;
  return keywordRules.find(({ test }) => test.test(text))?.type ?? null;
}

/**
 * Maps any collection type, old or new, onto the shared vocabulary. Values that match
 * no keyword fall back to the shelf; with no shelf rule they become "Collection".
 */
export function canonicalCollectionType(value: string | null | undefined, category?: string | null): CollectionType {
  // The old importer named unknown types after the shelf ("Posters collection");
  // the shelf name says nothing about the kind of collection, so drop it first.
  let text = (value ?? "").trim();
  if (category && text.toLowerCase().startsWith(category.toLowerCase())) text = text.slice(category.length).trim();
  if (/^collection$/i.test(text)) text = "";
  return matchCollectionType(text) ?? (category ? categoryFallback[category] : undefined) ?? "Collection";
}

export type CollectionTypeRow = {
  category: string;
  collectionType: string | null;
  formats: string[];
  tags: string[];
};

/**
 * Moves one stored item onto the shared vocabulary: its collection type, its
 * `collection-type:` tag, and the copy of the old type the importer also put into
 * Formats (the same value appearing twice as a tag).
 */
export function remapCollectionType(row: CollectionTypeRow, slug: (value: string) => string): CollectionTypeRow & { changed: boolean } {
  const old = row.collectionType?.trim() ?? "";
  const next = canonicalCollectionType(old, row.category);
  const oldKey = old.toLowerCase();
  const formats = old ? row.formats.filter((format) => format.trim().toLowerCase() !== oldKey) : row.formats;
  const keptFormatTags = new Set(formats.map((format) => `format:${slug(format)}`));
  const staleFormatTag = old ? `format:${slug(old)}` : null;
  const nextTag = `collection-type:${slug(next)}`;
  const tags: string[] = [];
  let placed = false;
  for (const tag of row.tags) {
    if (tag.startsWith("collection-type:")) {
      if (!placed) { tags.push(nextTag); placed = true; }
      continue;
    }
    if (staleFormatTag && tag === staleFormatTag && !keptFormatTags.has(tag)) continue;
    tags.push(tag);
  }
  if (!placed) tags.push(nextTag);
  const changed = next !== row.collectionType
    || formats.length !== row.formats.length
    || tags.length !== row.tags.length
    || tags.some((tag, index) => tag !== row.tags[index]);
  return { category: row.category, collectionType: next, formats, tags, changed };
}
