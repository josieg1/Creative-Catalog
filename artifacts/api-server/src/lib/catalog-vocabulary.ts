/**
 * Shared catalog labels. Synonyms resolve to a canonical facet value; values
 * without an approved mapping stay intact so a preview can surface them safely.
 */
export type CatalogVocabularyGroup = "topic" | "medium" | "format";
export type CatalogTagGroup = CatalogVocabularyGroup | "era" | "place" | "creator" | "source" | "source-type" | "collection-type";

type VocabularyEntry = {
  canonical: string;
  synonyms: string[];
};

const vocabulary: Record<CatalogVocabularyGroup, VocabularyEntry[]> = {
  topic: [
    { canonical: "3D", synonyms: ["3d design", "3d graphics", "3d modeling", "3d drawing", "3d materials", "3d mockups", "3d scanning", "3d spaces", "3d texturing", "text to 3d", "digital assets"] },
    { canonical: "Accessibility", synonyms: ["web accessibility", "inclusive design"] },
    { canonical: "Advertising", synonyms: ["advertising and magazines", "campaigns", "commercial art"] },
    { canonical: "Animation", synonyms: ["cellular automata animation", "generative animation", "frame animation", "2d animation", "3d animation"] },
    { canonical: "Architecture", synonyms: ["architectural design", "architecture reference"] },
    { canonical: "Architecture & Interiors", synonyms: ["architecture and interiors", "interior design", "home furnishings", "spatial design", "furniture", "decor", "hospitality", "home goods", "storefronts"] },
    { canonical: "Art", synonyms: ["digital art", "new media art", "conceptual art", "collectible artworks", "computer art", "decorative arts", "public art"] },
    { canonical: "Art Direction", synonyms: ["commercial direction", "visual direction"] },
    { canonical: "Art History", synonyms: ["history of art", "history", "judicial art", "social history"] },
    { canonical: "ASCII Art", synonyms: ["petscii", "text art"] },
    { canonical: "Audiovisual Performance", synonyms: ["audiovisual art", "audiovisual culture", "audiovisual performance", "sound-reactive art"] },
    { canonical: "Body", synonyms: ["bodies", "embodiment", "human performance"] },
    { canonical: "Brand Identity", synonyms: ["brand", "branding", "brand strategy", "logo", "identity system", "visual identity", "logotype", "logotypes", "hire a branding agency", "rebrand my business", "improve my brand identity", "branding case studies", "how to brand your business", "rebranding", "entertainment branding", "business", "identity"] },
    { canonical: "Cartography", synonyms: ["maps", "mapping"] },
    { canonical: "Collage", synonyms: ["illustration and collage"] },
    { canonical: "Color", synonyms: ["colour", "color systems", "color mapping", "color palettes", "colour systems", "monochrome", "gradient design"] },
    { canonical: "Contemporary Art", synonyms: ["contemporary art"] },
    { canonical: "Creative Coding", synonyms: ["creative technology", "procedural design", "cellular automata", "reaction diffusion", "particle simulation", "algorithmic art", "css"] },
    { canonical: "Creative Tools", synonyms: ["creative tool", "design tools", "tools and software", "creative software", "digital"] },
    { canonical: "Data Visualization", synonyms: ["data visualisation"] },
    { canonical: "Design", synonyms: ["design resources", "design systems", "design curation", "swiss design", "design education", "design system", "strategy", "shopping"] },
    { canonical: "Design Publishing", synonyms: ["design publishing", "digital publishing"] },
    { canonical: "Design Studios", synonyms: ["design studios", "design studio", "design agency", "branding agency", "creative portfolios", "creative studios", "mother", "mother design"] },
    { canonical: "Digital Interfaces", synonyms: ["digital interface", "interface", "interface design", "interface elements", "user interface", "web interfaces", "web interface reference", "communication"] },
    { canonical: "Drawing", synonyms: ["digital drawing", "generative drawing", "geometric drawing", "dithering"] },
    { canonical: "Ephemera", synonyms: ["collectibles", "collecting", "badges", "coupons", "currency", "holiday", "lottery", "milk caps", "tobacco"] },
    { canonical: "Exhibition Design", synonyms: ["exhibition design", "exhibition", "exhibitions"] },
    { canonical: "Fashion", synonyms: ["apparel", "clothing", "garments", "textile design"] },
    { canonical: "Face", synonyms: ["faces", "portrait", "portraits", "face morphing"] },
    { canonical: "Film & Moving Image", synonyms: ["film", "cinema", "moving image", "film and moving image", "film history", "film technique", "film stills", "video editing", "video effects", "motion picture", "cinematography", "documentary films", "film reviews"] },
    { canonical: "Food", synonyms: ["food and drink", "beverages", "cooking", "confectionery", "fruit", "ice cream", "beer", "food drink", "dining"] },
    { canonical: "Games", synonyms: ["gaming", "game art", "game graphics", "mazes"] },
    { canonical: "Generative Art", synonyms: ["generative", "generative art", "generative ai", "generative audio", "generative drawing", "generative typography", "shader art", "glitch art", "generative design", "geometric art", "mathematical art", "stereograms"] },
    { canonical: "Graphic Design", synonyms: ["graphic design", "poster design", "brand design", "commercial design", "posters", "shape design", "stenciling", "halftone"] },
    { canonical: "Grid Systems", synonyms: ["grid", "grids", "layout", "layouts", "layout systems", "grid based type", "grid construction"] },
    { canonical: "Image Editing", synonyms: ["image editing", "photo editing"] },
    { canonical: "Image Generation", synonyms: ["image generation"] },
    { canonical: "Image Processing", synonyms: ["image processing", "image conversion", "photo colorization", "image restoration"] },
    { canonical: "Illustration", synonyms: ["digital illustration", "isometric illustration", "clipart", "comics", "digital painting"] },
    { canonical: "Installation Art", synonyms: ["interactive installation", "light installation", "camera-based interaction", "camera based interaction", "mechanical display"] },
    { canonical: "Interactive Art", synonyms: ["interactive art", "interactive artwork", "interactive design", "participatory art"] },
    { canonical: "Lettering", synonyms: ["type design", "wood type", "alphabet", "glyphs"] },
    { canonical: "Light Art", synonyms: ["light art", "led art", "light installations"] },
    { canonical: "Live Visuals", synonyms: ["live visuals", "live visuals and stage design", "live performance", "music video"] },
    { canonical: "Logos", synonyms: ["logos", "logo design", "wordmark", "wordmarks", "logomark", "brand marks"] },
    { canonical: "Motion Design", synonyms: ["motion design", "motion graphics", "motion typography", "title design", "title sequence", "motion tracking"] },
    { canonical: "Music", synonyms: ["music", "music industry", "music generation", "music technology", "music visualization", "music visualisation", "sound recording", "midi", "audio editing", "interactive learning", "punk"] },
    { canonical: "Nature & Landscape", synonyms: ["nature", "landscape", "botany", "plants", "animals", "astronomy", "foliage", "bioluminescence"] },
    { canonical: "Open Source", synonyms: ["open source"] },
    { canonical: "Packaging", synonyms: ["product packaging", "food packaging", "gift wrap", "wrappers", "labels", "art supplies", "cereal boxes", "crate labels", "fireworks", "pharmacy"] },
    { canonical: "Paper Goods", synonyms: ["stationery", "paper goods", "postcards", "postcard", "paper craft", "paper engineering", "matchbooks", "die cuts", "office supplies", "stickers", "valentines"] },
    { canonical: "Pattern & Texture", synonyms: ["patterns", "pattern design", "surface pattern", "background textures", "texture generation", "ornaments", "motifs", "embroidery", "weaving", "cross stitch", "mandala"] },
    { canonical: "Photography", synonyms: ["photo", "photographic", "image discovery"] },
    { canonical: "Pixel Art", synonyms: ["pixel", "pixel graphics"] },
    { canonical: "Play & Childhood", synonyms: ["games toys and kids", "toys", "children's toys", "childrens toys", "play and childhood", "creative play", "children's books", "childrens books", "entertainment"] },
    { canonical: "Print & Publishing", synonyms: ["print", "printing", "editorial design", "magazines", "magazine", "zines", "books", "reading", "endpapers", "magazine covers"] },
    { canonical: "Print Culture", synonyms: ["print culture", "printed matter", "material culture", "philately", "postal service"] },
    { canonical: "Product Design", synonyms: ["product design", "product visualization", "mechanical design", "consumer goods", "household goods", "manufacturing", "mockups", "personal care"] },
    { canonical: "Risograph", synonyms: ["riso", "risograph printing"] },
    { canonical: "Science & Technology", synonyms: ["technology", "science", "simulation", "automation", "machine learning", "artificial intelligence", "health", "medicine", "space flight"] },
    { canonical: "Signage", synonyms: ["signs", "wayfinding"] },
    { canonical: "Sound Art", synonyms: ["sound art"] },
    { canonical: "Broadcast Design", synonyms: ["broadcast design", "broadcasting", "radio"] },
    { canonical: "Retro Computing", synonyms: ["retro computing", "operating systems"] },
    { canonical: "Sports & Movement", synonyms: ["sports", "movement", "sports and movement", "wrestling"] },
    { canonical: "Symbols & Language", synonyms: ["symbols", "unicode", "emoji", "language", "wordplay", "names and language", "text"] },
    { canonical: "Typography", synonyms: ["typographic", "typography", "fonts", "letterforms", "variable fonts", "font testing", "font effects", "type specimen", "subtitles", "type history"] },
    { canonical: "Travel & Transit", synonyms: ["transportation", "transit", "railway", "travel", "travel and transit", "transit design"] },
    { canonical: "Visual Research", synonyms: ["visual research", "visual culture", "visual systems", "visual composition", "visual effects", "visual search", "visual reference", "archival collection", "culture", "abstract visuals", "digital culture", "pop culture"] },
    { canonical: "Web Design", synonyms: ["web design", "website design", "web development", "web directories", "personal websites", "tumblr"] },
    { canonical: "Club Culture", synonyms: ["nightlife"] },
    { canonical: "Geometry", synonyms: [] },
    { canonical: "Glass", synonyms: ["glassmaking"] },
    { canonical: "Graffiti", synonyms: [] },
    { canonical: "Sculpture", synonyms: ["sculpture and objects"] },
    { canonical: "Street Culture", synonyms: [] },
    { canonical: "Time-Based Art", synonyms: ["time based art", "time-based art"] },
    { canonical: "Vector Graphics", synonyms: ["svg"] },
    { canonical: "Writing", synonyms: ["writing", "writing resources", "literature", "language play"] },
  ],
  medium: [
    { canonical: "3D", synonyms: ["3d graphics", "3d modeling", "three dimensional", "digital assets"] },
    { canonical: "Digital", synonyms: ["web", "online", "software", "interactive", "text", "image", "paper", "code", "color"] },
    { canonical: "Film & Video", synonyms: ["film", "video", "moving image", "cinema", "audiovisual", "motion"] },
    { canonical: "Illustration", synonyms: ["drawing", "digital illustration"] },
    { canonical: "Installation", synonyms: ["light", "kinetic display", "light installation"] },
    { canonical: "Photography", synonyms: ["photographic", "photo"] },
    { canonical: "Print", synonyms: ["printed matter", "paper", "advertising", "books", "periodicals"] },
    { canonical: "Packaging", synonyms: ["package design"] },
    { canonical: "Sound", synonyms: ["audio", "music", "sound recording"] },
    { canonical: "Textile", synonyms: ["fabric", "weaving"] },
    { canonical: "Typography", synonyms: ["type", "lettering"] },
  ],
  format: [
    { canonical: "Archive", synonyms: ["archival collection", "digital archive", "interactive archive", "research archive", "community archive", "film archive", "music archive", "photo archive", "poster archive", "sign archive", "transport archive", "emulation archive"] },
    { canonical: "Are.na channel", synonyms: ["arena channel", "are.na channel", "channel"] },
    { canonical: "Asset library", synonyms: ["asset collection", "digital assets", "background image library", "3d asset library", "generator library"] },
    { canonical: "Blog", synonyms: ["design blog", "visual blog", "inspiration blog"] },
    { canonical: "Directory", synonyms: ["reference directory", "website directory", "channel directory", "useful site directory", "open source tool directory", "tool directory", "archive directory", "curated web directory", "curated links"] },
    { canonical: "Exhibition", synonyms: ["exhibition", "exhibitions"] },
    { canonical: "Gallery", synonyms: ["website gallery", "photo gallery", "video gallery", "project gallery", "button gallery", "design gallery"] },
    { canonical: "Generator", synonyms: ["svg generator", "code generator", "image generator", "pattern generator", "texture generator", "typeface generator", "logo maker", "color palette generator", "colour palette generator", "gradient generator", "mockup generator", "music generator", "particle simulation"] },
    { canonical: "Installation", synonyms: ["light installation", "camera based installation"] },
    { canonical: "Magazine", synonyms: ["periodical", "magazine archive"] },
    { canonical: "Magazine & Publication", synonyms: ["design publication", "editorial publication", "html5 publication"] },
    { canonical: "Packaging", synonyms: ["product packaging", "packaging"] },
    { canonical: "Portfolio", synonyms: ["studio portfolio", "designer portfolio", "production portfolio", "creative portfolio"] },
    { canonical: "Poster", synonyms: ["poster collection", "posters", "poster reference", "poster design"] },
    { canonical: "Print ephemera", synonyms: ["print-ephemera", "printed ephemera", "print collection"] },
    { canonical: "Reference collection", synonyms: ["reference archive", "reference library", "visual reference", "typography reference", "graphic design reference", "photography reference", "film reference library", "sports and movement reference", "digital interfaces reference", "illustration and collage reference", "data and diagrams reference", "creative tool reference", "advertising reference", "website reference", "historical design reference", "material reference", "symbol reference", "stationery reference", "poster reference", "reference spreadsheet", "moving image", "photography", "pattern", "signage", "typography", "brand identity", "toy", "accessibility guide", "paper mechanisms"] },
    { canonical: "Scans", synonyms: ["3d scans", "scans"] },
    { canonical: "Shop", synonyms: ["store", "storefront"] },
    { canonical: "Stationery", synonyms: ["cards and stationery collection", "stationery collection"] },
    { canonical: "Studio site", synonyms: ["studio website", "design studio site"] },
    { canonical: "Performance", synonyms: ["live visual project", "audiovisual performance", "performance project", "audiovisual session"] },
    { canonical: "Tutorial", synonyms: ["tutorial library", "creative coding tutorial"] },
    { canonical: "Tool", synonyms: ["creative tool", "design tool", "browser based tool", "browser based generator", "browser based drawing tool", "image editor", "image effect tool", "image effects tool", "image processing tool", "browser app", "software", "web design tool", "image restoration", "interactive shader", "interactive type", "visual search engine"] },
    { canonical: "Video", synonyms: ["video channel", "video group", "process video", "motion graphics", "frame animation", "cellular automata animation", "moving image", "motion design", "motion typography", "title sequence"] },
    { canonical: "Website", synonyms: ["website", "interactive website", "festival website"] },
    { canonical: "Template", synonyms: ["printable templates"] },
  ],
};

function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** A stable tag slug stays nonempty for symbols and avoids long-value collisions. */
export function catalogTagSlug(value: string): string {
  const normalized = value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(16).padStart(8, "0");
  let slug = normalized.toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!slug) {
    slug = [...value].map((character) => `u${character.codePointAt(0)?.toString(16) ?? "0"}`).join("-");
  }
  if (slug.length > 44) slug = `${slug.slice(0, 35).replace(/-+$/g, "")}-${suffix}`;
  return slug;
}

const synonymMaps = Object.fromEntries(
  Object.entries(vocabulary).map(([group, entries]) => [
    group,
    new Map(entries.flatMap(({ canonical, synonyms }) =>
      [canonical, ...synonyms].map((value) => [normalize(value), canonical] as const),
    )),
  ]),
) as Record<CatalogVocabularyGroup, Map<string, string>>;

const genericEvidenceTerms = new Set(["art", "design", "digital", "print", "text", "technology"]);
const topicTerms = vocabulary.topic.flatMap(({ canonical, synonyms }) =>
  [...new Set([canonical, ...synonyms])]
    .map((term) => ({ canonical, term: normalize(term) }))
    .filter(({ term }) => term.length > 1 && !genericEvidenceTerms.has(term)),
).sort((a, b) => b.term.length - a.term.length);

const compoundSeparators = /\s*(?:,|&|\+|\/|\band\b)\s*/i;

/** Convert a known synonym to its canonical display value; leave unknown text unchanged. */
export function canonicalCatalogValues(group: CatalogVocabularyGroup, raw: string): string[] {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value) return [];
  const map = synonymMaps[group];
  const exact = map.get(normalize(value));
  if (exact) return [exact];

  const parts = value.split(compoundSeparators).map((part) => part.trim()).filter(Boolean);
  if (parts.length > 1) {
    const mapped = parts.map((part) => map.get(normalize(part)));
    if (mapped.every((part): part is string => Boolean(part))) return [...new Set(mapped)];
  }
  if (group === "format") {
    const normalized = normalize(value);
    const broad: string[] = [];
    if (/\b(asset|assets|stock)\b/.test(normalized)) broad.push("Asset library");
    if (/\b(generator|generators|generative|generation)\b/.test(normalized)) broad.push("Generator");
    if (/\b(directory|directories|index|catalog)\b/.test(normalized)) broad.push("Directory");
    if (/\b(scan|scans|scanning)\b/.test(normalized)) broad.push("Scans");
    if (/\b(portfolio|reel)\b/.test(normalized)) broad.push("Portfolio");
    if (/\b(studio|foundry)\b/.test(normalized)) broad.push("Studio site");
    if (/\b(gallery|showcase)\b/.test(normalized)) broad.push("Gallery");
    if (/\b(artwork|artworks|visual direction|graphic design|glitch art|generative artwork|interactive text artwork)\b/.test(normalized)) broad.push("Gallery");
    if (/\b(magazine|periodical|publication|zine|book)\b/.test(normalized)) broad.push("Magazine & Publication");
    if (/\b(blog|journal)\b/.test(normalized)) broad.push("Blog");
    if (/\b(shop|store|storefront)\b/.test(normalized)) broad.push("Shop");
    if (/\b(poster|posters)\b/.test(normalized)) broad.push("Poster");
    if (/\b(stationery|postcard|postcards|paper goods)\b/.test(normalized)) broad.push("Stationery");
    if (/\b(installation|installations)\b/.test(normalized)) broad.push("Installation");
    if (/\b(exhibition|exhibitions|festival)\b/.test(normalized)) broad.push("Exhibition");
    if (/\b(reference|specimen|collection|library|database|archive|archives|reader|feed|index|catalog|resource|typeface|visual direction|writing resource|copyable text resource)\b/.test(normalized)) {
      broad.push(/\b(reference|specimen|library)\b/.test(normalized) ? "Reference collection" : "Archive");
    }
    if (/\b(video|film|animation|motion graphics)\b/.test(normalized)) broad.push("Video");
    if (/\b(copyable|character graphics|tileable texture)\b/.test(normalized)) broad.push("Asset library");
    if (/\b(tool|tools|editor|application|app|builder|constructor|simulator|emulator|converter|conversion|instrument|sandbox|software|interface|designer|explorer|player|display|output|effect|visualizer|visualiser|visualization|visualisation|preview|previewer|tester|processing|drawing|model|modeling|recreation|export|demo|colorizer|colourizer)\b/.test(normalized)) broad.push("Tool");
    if (/\b(guide|tutorial|article|resource)\b/.test(normalized)) broad.push(/\b(tutorial)\b/.test(normalized) ? "Tutorial" : "Reference collection");
    if (broad.length) return [...new Set(broad)];
  }
  return [value];
}

/** True when a value has an explicit synonym, compound, or approved broad-format mapping. */
export function isApprovedCatalogValue(group: CatalogVocabularyGroup, raw: string): boolean {
  const value = normalize(raw);
  if (!value) return false;
  if (synonymMaps[group].has(value)) return true;
  const parts = value.split(compoundSeparators).filter(Boolean);
  if (parts.length > 1 && parts.every((part) => synonymMaps[group].has(part))) return true;
  return group === "format" && canonicalCatalogValues(group, raw).some((canonical) => normalize(canonical) !== value);
}

/**
 * Policy for every tag group. The first three groups use the synonym maps above;
 * the remaining groups intentionally preserve their detailed identity.
 */
export const catalogTagGroupPolicy: Record<CatalogTagGroup, string> = {
  topic: "Use canonical labels and synonyms below; add every topic supported by title, address, or reliable description/content evidence.",
  medium: "Use the shared medium labels and synonyms below; unknown values stay visible for review.",
  format: "Use shared format labels and synonyms below; unknown values stay visible for review.",
  era: "Convert exact years to their decade; retain named periods as written.",
  place: "Preserve each place value as written; flag close variants for review instead of merging.",
  creator: "Preserve each creator value as written; flag close variants for review instead of merging.",
  source: "Use the stable source identifier derived from the URL host; known host aliases are listed in catalog-tags.ts.",
  "source-type": "Keep the detailed facet value exactly as written; derive its tag slug without collapsing labels.",
  "collection-type": "Keep the detailed facet value exactly as written; derive its tag slug without collapsing labels.",
};

/** Find supported topics from explicit title, address, or description evidence. */
export function inferCatalogTopics(evidence: string): string[] {
  const text = ` ${normalize(evidence)} `;
  const found = new Set<string>();
  for (const { canonical, term } of topicTerms) {
    if (text.includes(` ${term} `)) found.add(canonical);
  }
  return [...found].sort((a, b) => a.localeCompare(b));
}

/** Vocabulary groups with an approved alias map, used by import and retag flows. */
export const catalogVocabulary = vocabulary;
