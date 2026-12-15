import { defaultCatalogTags } from "./catalog-tags";

export type CatalogFacetValues = {
  topics: string[];
  mediums: string[];
  formats: string[];
  periods: string[];
  dateStart: number | null;
  dateEnd: number | null;
  places: string[];
  creators: string[];
  sourceType: string | null;
  collectionType: string | null;
};

export type CatalogMetadataSignals = {
  sourceUrl: string;
  title: string;
  description?: string | null;
  pageText?: string;
  keywords?: string[];
  creators?: string[];
  places?: string[];
};

type DomainRule = {
  domain: string;
  category?: string;
  sourceType: string;
  collectionType: string;
  mediums: string[];
};

const domainRules: DomainRule[] = [
  {
    domain: "movingimagearchive.com",
    category: "Moving Image",
    sourceType: "Digital archive",
    collectionType: "Film archive",
    mediums: ["Film", "Video"],
  },
  {
    domain: "constraint.systems",
    category: "Creative Tools",
    sourceType: "Creative tool directory",
    collectionType: "Creative tool",
    mediums: ["Digital", "Web"],
  },
  {
    domain: "searchsystem.co",
    category: "Creative Tools",
    sourceType: "Design resource",
    collectionType: "Creative tool",
    mediums: ["Digital", "Web"],
  },
  {
    domain: "readymag.com",
    category: "Website Inspiration",
    sourceType: "Design platform",
    collectionType: "Website gallery",
    mediums: ["Digital", "Web"],
  },
  {
    domain: "gallery98.org",
    category: "Website Inspiration",
    sourceType: "Design gallery",
    collectionType: "Website gallery",
    mediums: ["Digital", "Web"],
  },
  {
    domain: "maxibestof.one",
    category: "Website Inspiration",
    sourceType: "Design gallery",
    collectionType: "Website directory",
    mediums: ["Digital", "Web"],
  },
  {
    domain: "flickr.com",
    sourceType: "Photo-sharing platform",
    collectionType: "Photo gallery",
    mediums: ["Photography"],
  },
];

const categoryRules: Array<{ category: string; terms: string[] }> = [
  { category: "Moving Image", terms: ["moving image", "film archive", "film collection", "cinema", "motion picture", "video archive", "documentary film"] },
  { category: "Creative Tools", terms: ["creative tool", "design tool", "tool directory", "generator", "pixel editor", "font finder", "color picker", "interactive tool", "software for designers", "browser-based tool"] },
  { category: "Website Inspiration", terms: ["website gallery", "website examples", "web inspiration", "web design", "website design", "portfolio", "design inspiration", "site directory", "landing page inspiration"] },
  { category: "Advertising & Magazines", terms: ["advertising archive", "magazine", "periodical", "ad campaign", "print advertisement", "editorial design"] },
  { category: "Architecture & Interiors", terms: ["architecture", "interior design", "building archive", "interiors", "furniture design", "architectural photography"] },
  { category: "Cards & Stationery", terms: ["greeting card", "stationery", "postcard", "invitation design", "paper goods"] },
  { category: "Fashion", terms: ["fashion archive", "fashion history", "garment", "clothing collection", "textile design"] },
  { category: "Music", terms: ["music archive", "album cover", "record sleeve", "music poster", "record label", "sound archive"] },
  { category: "Packaging", terms: ["packaging design", "product packaging", "package design", "label design", "food packaging"] },
  { category: "Travel & Transit", terms: ["transit archive", "railway", "train tickets", "travel ephemera", "airline design", "transport history"] },
  { category: "Patterns & Motifs", terms: ["pattern archive", "surface pattern", "motif collection", "ornament design", "textile pattern"] },
  { category: "Games, Toys & Kids", terms: ["toy archive", "children's books", "children's toys", "board game", "play and childhood", "kids design"] },
  { category: "Typography", terms: ["type specimen", "typeface", "font archive", "lettering", "typography"] },
  { category: "Signs", terms: ["sign archive", "signage", "wayfinding", "shop signs", "neon signs"] },
  { category: "Posters", terms: ["poster archive", "poster collection", "poster design", "event poster"] },
  { category: "Ephemera", terms: ["ephemera", "printed matter", "flyer archive", "ticket collection", "receipts", "printed paper", "paper artifacts"] },
  { category: "Compilations", terms: ["visual index", "reference library", "online archive", "digital collection", "database of", "collection of links", "research resource", "directory of"] },
];

const topicRules: Array<{ topic: string; terms: string[] }> = [
  { topic: "graphic design", terms: ["graphic design", "poster", "visual identity", "lettering", "typography"] },
  { topic: "print culture", terms: ["printed matter", "ephemera", "magazine", "flyer", "postcard", "paper goods"] },
  { topic: "web design", terms: ["website", "web design", "web inspiration", "digital interface", "online portfolio"] },
  { topic: "visual research", terms: ["archive", "index", "directory", "reference library", "collection"] },
  { topic: "architecture and interiors", terms: ["architecture", "interior", "building", "furniture"] },
  { topic: "fashion", terms: ["fashion", "garment", "clothing", "textile"] },
  { topic: "music", terms: ["music", "album cover", "record sleeve", "sound"] },
  { topic: "film and moving image", terms: ["film", "cinema", "video", "moving image"] },
  { topic: "play and childhood", terms: ["toy", "game", "children", "childhood"] },
  { topic: "travel and transit", terms: ["travel", "transit", "railway", "airline", "transport"] },
];

const mediumRules: Array<{ medium: string; terms: string[] }> = [
  { medium: "Print", terms: ["print", "printed", "paper", "poster", "magazine", "book", "zine", "flyer"] },
  { medium: "Photography", terms: ["photograph", "photography", "photo archive", "photobook"] },
  { medium: "Film", terms: ["film", "cinema", "motion picture", "movie"] },
  { medium: "Video", terms: ["video", "moving image", "motion graphics"] },
  { medium: "Digital", terms: ["digital", "software", "interactive", "online", "web app"] },
  { medium: "Web", terms: ["website", "web design", "web-based", "browser"] },
  { medium: "Illustration", terms: ["illustration", "illustrated", "drawing"] },
  { medium: "Typography", terms: ["typography", "typeface", "font", "lettering"] },
  { medium: "Textile", terms: ["textile", "fabric", "woven", "pattern design"] },
  { medium: "Sound", terms: ["sound", "audio", "music", "recording"] },
  { medium: "Packaging", terms: ["packaging", "package design", "product label"] },
];

const collectionRules: Array<{ value: string; terms: string[] }> = [
  { value: "Archive", terms: ["archive", "archival collection", "historic collection"] },
  { value: "Index", terms: ["index", "indexed", "searchable collection"] },
  { value: "Directory", terms: ["directory", "list of", "catalog of links"] },
  { value: "Gallery", terms: ["gallery", "showcase", "selection of sites"] },
  { value: "Database", terms: ["database", "searchable database"] },
  { value: "Library", terms: ["library", "reference library", "reading room"] },
  { value: "Creative tool", terms: ["tool", "generator", "editor", "browser app"] },
  { value: "Collection", terms: ["collection", "collections", "holdings"] },
];

const sourceTypeRules: Array<{ value: string; terms: string[] }> = [
  { value: "Museum", terms: ["museum", "museum collection"] },
  { value: "Library", terms: ["library", "public library", "special collections"] },
  { value: "University archive", terms: ["university archive", "college archive", "university library"] },
  { value: "Archive", terms: ["archive", "archival collection", "heritage collection"] },
  { value: "Publisher", terms: ["publisher", "publishing house", "magazine publisher"] },
  { value: "Design studio", terms: ["design studio", "creative studio", "independent studio"] },
  { value: "Creative tool", terms: ["creative tool", "design tool", "generator", "software for designers"] },
  { value: "Design gallery", terms: ["design gallery", "website gallery", "design showcase"] },
];

function getHost(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function matchingDomainRule(host: string): DomainRule | undefined {
  return domainRules.find(({ domain }) => host === domain || host.endsWith(`.${domain}`));
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/&amp;/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}

function scoreTerms(text: string, terms: string[]): number {
  return terms.reduce((score, term) => score + (text.includes(normalizeText(term)) ? (term.includes(" ") ? 3 : 1) : 0), 0);
}

function pickCategory(signals: CatalogMetadataSignals, categories: string[]): string {
  const host = getHost(signals.sourceUrl);
  const domainRule = matchingDomainRule(host);
  if (domainRule?.category && categories.includes(domainRule.category)) return domainRule.category;

  const text = normalizeText([
    host,
    signals.title,
    signals.description ?? "",
    ...(signals.keywords ?? []),
    signals.pageText?.slice(0, 5_000) ?? "",
  ].join(" "));
  const ranked = categoryRules
    .filter(({ category }) => categories.includes(category))
    .map(({ category, terms }) => ({ category, score: scoreTerms(text, terms) }))
    .sort((a, b) => b.score - a.score || a.category.localeCompare(b.category));
  const best = ranked[0];
  if (best && best.score > 0) return best.category;
  return categories.includes("Compilations") ? "Compilations" : categories[0] ?? "Compilations";
}

function uniqueValues(values: Array<string | null | undefined>, max = 12): string[] {
  const seen = new Set<string>();
  const output: string[] = [];
  for (const raw of values) {
    const value = raw?.trim().replace(/\s+/g, " ").slice(0, 100);
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(value);
    if (output.length >= max) break;
  }
  return output;
}

function tagValue(tag: string, group: string): string | null {
  if (!tag.startsWith(`${group}:`)) return null;
  return tag.slice(group.length + 1).replaceAll("-", " ");
}

export function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

function explicitDates(text: string): { periods: string[]; dateStart: number | null; dateEnd: number | null } {
  const periods: string[] = [];
  const decadeMatches = [...text.matchAll(/\b(?:18|19|20)\d0s\b/gi)].map(([match]) => match);
  periods.push(...decadeMatches);

  const namedPeriods = [
    ["mid-century", /\bmid[\s-]century\b/i],
    ["postwar", /\bpost[\s-]war\b/i],
    ["early 20th century", /\bearly twentieth century\b|\bearly 20th century\b/i],
    ["late 20th century", /\blate twentieth century\b|\blate 20th century\b/i],
    ["21st century", /\b(?:twenty[\s-]first|21st) century\b/i],
  ] as const;
  for (const [label, pattern] of namedPeriods) {
    if (pattern.test(text)) periods.push(label);
  }

  const range = text.match(/\b(1[0-9]{3}|20[0-9]{2})\s*(?:–|—|-|to|through)\s*(1[0-9]{3}|20[0-9]{2})\b/i);
  if (range) {
    const start = Number(range[1]);
    const end = Number(range[2]);
    if (start <= end) return { periods: uniqueValues(periods), dateStart: start, dateEnd: end };
  }

  const year = text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  const singleYear = year ? Number(year[1]) : null;
  return {
    periods: uniqueValues(periods),
    dateStart: singleYear,
    dateEnd: singleYear,
  };
}

export function inferCatalogCategory(signals: CatalogMetadataSignals, categories: string[]): string {
  return pickCategory(signals, categories);
}

export function inferCatalogFacets(
  signals: CatalogMetadataSignals,
  category: string,
  existingTags: string[] = [],
): CatalogFacetValues {
  const host = getHost(signals.sourceUrl);
  const domainRule = matchingDomainRule(host);
  const text = normalizeText([
    host,
    signals.title,
    signals.description ?? "",
    ...(signals.keywords ?? []),
    signals.pageText?.slice(0, 5_000) ?? "",
  ].join(" "));
  const defaultTags = defaultCatalogTags(category, signals.sourceUrl);
  const defaultTopic = tagValue(defaultTags.find((tag) => tag.startsWith("topic:")) ?? "", "topic");
  const defaultFormat = tagValue(defaultTags.find((tag) => tag.startsWith("format:")) ?? "", "format");
  const legacyTopics = existingTags.map((tag) => tagValue(tag, "topic")).filter((value): value is string => Boolean(value));
  const legacyFormats = existingTags.map((tag) => tagValue(tag, "format")).filter((value): value is string => Boolean(value));
  const legacyPeriods = existingTags.map((tag) => tagValue(tag, "era")).filter((value): value is string => Boolean(value));
  const foundTopics = topicRules
    .filter(({ terms }) => scoreTerms(text, terms) > 0)
    .map(({ topic }) => topic);
  const foundMediums = mediumRules
    .filter(({ terms }) => scoreTerms(text, terms) > 0)
    .map(({ medium }) => medium);
  const periodsFromText = explicitDates(`${signals.title} ${signals.description ?? ""} ${(signals.keywords ?? []).join(" ")}`);
  const sourceType = domainRule?.sourceType ?? sourceTypeRules.find(({ terms }) => scoreTerms(text, terms) > 0)?.value ?? "Independent website";
  const collectionType =
    domainRule?.collectionType ??
    collectionRules.find(({ terms }) => scoreTerms(text, terms) > 0)?.value ??
    (category === "Website Inspiration" ? "Website gallery" :
      category === "Creative Tools" ? "Creative tool" :
        category === "Moving Image" ? "Film archive" :
          category === "Ephemera" ? "Print collection" :
            category === "Compilations" ? "Reference index" : `${category} collection`);

  return {
    topics: uniqueValues([...(signals.keywords ?? []), ...legacyTopics, ...(defaultTopic ? [defaultTopic] : []), ...foundTopics], 8),
    mediums: uniqueValues([...(domainRule?.mediums ?? []), ...foundMediums], 8),
    formats: uniqueValues([...legacyFormats, ...(defaultFormat ? [defaultFormat] : []), collectionType], 8),
    periods: uniqueValues([...legacyPeriods, ...periodsFromText.periods], 8),
    dateStart: periodsFromText.dateStart,
    dateEnd: periodsFromText.dateEnd,
    places: uniqueValues(signals.places ?? [], 12),
    creators: uniqueValues(signals.creators ?? [], 12),
    sourceType,
    collectionType,
  };
}

export function mergeCatalogFacets(
  input: Partial<CatalogFacetValues>,
  signals: CatalogMetadataSignals,
  category: string,
  existingTags: string[] = [],
): CatalogFacetValues {
  const inferred = inferCatalogFacets(signals, category, existingTags);
  return {
    topics: uniqueValues(input.topics ?? inferred.topics),
    mediums: uniqueValues(input.mediums ?? inferred.mediums),
    formats: uniqueValues(input.formats ?? inferred.formats),
    periods: uniqueValues(input.periods ?? inferred.periods),
    dateStart: input.dateStart === undefined ? inferred.dateStart : input.dateStart,
    dateEnd: input.dateEnd === undefined ? inferred.dateEnd : input.dateEnd,
    places: uniqueValues(input.places ?? inferred.places),
    creators: uniqueValues(input.creators ?? inferred.creators),
    sourceType: input.sourceType === undefined ? inferred.sourceType : input.sourceType?.trim() || null,
    collectionType: input.collectionType === undefined ? inferred.collectionType : input.collectionType?.trim() || null,
  };
}

export function tagsFromCatalogFacets(facets: CatalogFacetValues, category: string, sourceUrl: string): string[] {
  const defaults = defaultCatalogTags(category, sourceUrl);
  const source = defaults.find((tag) => tag.startsWith("source:"));
  const tags = [
    ...facets.topics.slice(0, 2).map((value) => `topic:${slug(value)}`),
    ...facets.mediums.slice(0, 1).map((value) => `medium:${slug(value)}`),
    ...facets.formats.slice(0, 2).map((value) => `format:${slug(value)}`),
    ...facets.periods.slice(0, 1).map((value) => `era:${slug(value)}`),
    ...facets.places.slice(0, 1).map((value) => `place:${slug(value)}`),
    ...facets.creators.slice(0, 1).map((value) => `creator:${slug(value)}`),
    ...(source ? [source] : []),
    ...(facets.sourceType ? [`source-type:${slug(facets.sourceType)}`] : []),
    ...(facets.collectionType ? [`collection-type:${slug(facets.collectionType)}`] : []),
  ].filter((tag) => tag.length <= 60);
  return [...new Set(tags)].slice(0, 12);
}
