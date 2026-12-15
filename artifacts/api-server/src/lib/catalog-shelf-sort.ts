/**
 * Suggests a better shelf for catalog entries (Are.na channels by default) from what
 * they are about: their title, the channel's address, their tags and description.
 * A channel full of animation GIFs filed under Moodboards/Directories moves to
 * Motion Design; one already on a shelf that fits its subject stays put.
 */

/** Shelves that hold anything; entries here move whenever a topical shelf fits. */
export const generalShelves = new Set(["Compilations", "Moodboards/Directories"]);

type Terms = { strong: string[]; weak?: string[] };

/** Topical shelves and the words that place an entry on them. */
export const shelfTerms: Record<string, Terms> = {
  "Motion Design": {
    strong: ["animation", "animated", "animate", "animator", "motion graphics", "motion design", "mograph", "gif", "kinetic", "stop motion", "claymation", "frame by frame", "title sequence", "after effects", "cinema 4d", "c4d", "lottie", "rotoscope", "flipbook", "3d animation", "2d animation", "cel animation", "looping", "motion"],
    weak: ["loop", "morph", "transition"],
  },
  "Moving Image": {
    strong: ["film", "cinema", "movie", "footage", "documentary", "cinematography", "film still", "vhs", "music video", "filmmaker", "criterion", "screen grab", "video art"],
    weak: ["video", "director", "scene"],
  },
  "Typography": {
    strong: ["typography", "typeface", "font", "lettering", "letterform", "type specimen", "glyph", "calligraphy", "type design", "kinetic type"],
    weak: ["type", "letter", "alphabet"],
  },
  "Font Foundries": { strong: ["foundry", "type foundry"] },
  "Graphic Design": {
    strong: ["graphic design", "logo", "visual identity", "branding", "brand identity", "pictogram", "trademark", "swiss design", "international style"],
    weak: ["identity", "grid", "icon", "symbol", "layout"],
  },
  "Illustration & Collage": {
    strong: ["illustration", "illustrator", "collage", "comic", "cartoon", "drawing", "sketchbook"],
    weak: ["sketch", "painting", "doodle"],
  },
  "Photography": {
    strong: ["photography", "photograph", "photographer", "polaroid", "analog photography", "film photography", "photobook"],
    weak: ["photo", "portrait", "snapshot", "camera"],
  },
  "Posters": { strong: ["poster", "gig poster", "propaganda poster"], weak: ["propaganda"] },
  "Editorial & Print": {
    strong: ["editorial", "book design", "zine", "risograph", "riso", "publication design", "book cover", "printed matter"],
    weak: ["book", "print", "publication", "cover"],
  },
  "Advertising & Magazines": { strong: ["advertising", "advert", "magazine", "commercial", "print ad"], weak: ["campaign"] },
  "Data & Diagrams": {
    strong: ["data visualization", "data visualisation", "dataviz", "infographic", "diagram", "information design", "cartography", "chart"],
    weak: ["map", "data"],
  },
  "Digital Interfaces": {
    strong: ["user interface", "interface", "ui design", "ux", "gui", "operating system", "hud", "software design", "app design", "screen design"],
    weak: ["ui", "screen", "software", "computer"],
  },
  "Website Inspiration": { strong: ["web design", "website", "landing page", "web inspiration", "web 1.0"], weak: ["web", "site", "internet"] },
  "Architecture & Interiors": {
    strong: ["architecture", "architectural", "interior", "interior design", "furniture", "brutalism", "brutalist", "building"],
    weak: ["house", "room", "space", "chair"],
  },
  "Fashion": { strong: ["fashion", "clothing", "garment", "streetwear", "textile", "menswear", "womenswear"], weak: ["outfit", "wear", "style"] },
  "Music": {
    strong: ["music", "album cover", "album art", "record sleeve", "vinyl", "cassette", "mixtape", "record label", "gig"],
    weak: ["album", "record", "band", "sound"],
  },
  "Games, Toys & Kids": {
    strong: ["video game", "game design", "toy", "children", "childrens book", "arcade", "board game", "pixel art"],
    weak: ["game", "kid", "play"],
  },
  "Sports & Movement": { strong: ["sport", "football", "soccer", "skateboard", "skate", "dance", "athletic", "olympic", "basketball"], weak: ["movement", "body"] },
  "Travel & Transit": { strong: ["travel", "transit", "railway", "airline", "airport", "subway", "metro", "tourism", "train"], weak: ["bus", "journey"] },
  "Signs": { strong: ["signage", "wayfinding", "shop sign", "storefront", "shopfront", "neon sign", "hand painted sign"], weak: ["sign"] },
  "Patterns & Motifs": { strong: ["pattern", "motif", "ornament", "texture", "repeat pattern", "tile"], weak: ["surface"] },
  "Packaging": { strong: ["packaging", "package design", "label design", "product label", "wrapper"], weak: ["label", "bottle"] },
  "Cards & Stationery": { strong: ["stationery", "postcard", "greeting card", "letterhead", "envelope", "invitation", "stamp"], weak: ["card"] },
  "Ephemera": { strong: ["ephemera", "ticket", "receipt", "matchbook", "flyer", "printed ephemera"], weak: ["paper"] },
  "Light Installations": { strong: ["light installation", "lighting", "light art", "led installation"], weak: ["light", "led"] },
  "Live Visuals & Stage Design": { strong: ["vj", "live visual", "stage design", "projection mapping", "scenography", "set design", "concert visual"], weak: ["stage", "projection"] },
  "Exhibitions": { strong: ["exhibition", "exhibition design", "museum display"], weak: ["museum", "show"] },
  "Creative Tools": { strong: ["creative tool", "design tool", "generator", "plugin", "resource"], weak: ["tool", "software"] },
  "Studios": { strong: ["design studio", "studio", "agency", "portfolio"] },
};

const stopWords = new Set(["and", "of", "the", "a", "an", "for", "in", "on", "with", "to", "by", "at"]);

function singular(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(ss|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !/(ss|us|is)$/.test(word)) return word.slice(0, -1);
  return word;
}

function tokens(text: string): string {
  const words = text
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9.]+/g, " ")
    .replace(/(^|\s)\.|\.(\s|$)/g, " ")
    .split(/\s+/)
    .filter((word) => word && !stopWords.has(word))
    .map(singular);
  return ` ${words.join(" ")} `;
}

const compiled = Object.entries(shelfTerms).map(([shelf, { strong, weak = [] }]) => ({
  shelf,
  terms: [
    ...strong.map((term) => ({ term, needle: tokens(term), weight: term.includes(" ") ? 3 : 2 })),
    ...weak.map((term) => ({ term, needle: tokens(term), weight: 1 })),
  ].sort((a, b) => b.needle.length - a.needle.length), // longer phrases first
}));

/** Words from an Are.na channel address: are.na/someone/stop-motion-loops-abc12 → "stop motion loops". */
export function channelWords(sourceUrl: string): string {
  try {
    const url = new URL(sourceUrl);
    if (!/(^|\.)are\.na$/i.test(url.hostname)) return "";
    const last = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
    return decodeURIComponent(last).replace(/-[a-z0-9]{5,8}$/i, "").replace(/[-_]+/g, " ");
  } catch {
    return "";
  }
}

export function isArenaUrl(sourceUrl: string): boolean {
  try {
    return /(^|\.)are\.na$/i.test(new URL(sourceUrl).hostname);
  } catch {
    return false;
  }
}

export type ShelfSortInput = { title: string; sourceUrl: string; description: string | null; category: string; tags: string[] };
export type ShelfScore = { shelf: string; score: number; matched: string[] };
export type ShelfSuggestion = {
  action: "move" | "keep" | "unsure" | "review";
  to: string | null;
  scores: ShelfScore[];
  reason: string;
};

export function scoreShelves(input: ShelfSortInput): ShelfScore[] {
  const tagText = input.tags
    .filter((tag) => /^(topic|medium|format):/.test(tag))
    .map((tag) => tag.slice(tag.indexOf(":") + 1).replaceAll("-", " "))
    .join(" | ");
  const fields = [
    { text: tokens(`${input.title} | ${channelWords(input.sourceUrl)}`), factor: 2 },
    { text: tokens(tagText), factor: 1 },
    { text: tokens(input.description ?? ""), factor: 1 },
  ];
  return compiled
    .map(({ shelf, terms }) => {
      let score = 0;
      const matched = new Set<string>();
      for (const { term, needle, weight } of terms) {
        // Skip a term that only appears inside a longer phrase already counted.
        for (const { text, factor } of fields) {
          if (!text.includes(needle)) continue;
          if ([...matched].some((done) => tokens(done).includes(needle))) continue;
          score += weight * factor;
          matched.add(term);
        }
      }
      return { shelf, score, matched: [...matched] };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

/** Minimum score to move: one strong word in the title, or several weaker signals. */
const moveThreshold = 4;

/**
 * Entries on a general shelf move when a topical shelf clearly fits. Entries already on
 * a topical shelf are only flagged for review ("review"), unless fromAnyShelf is set,
 * because a curated choice like Packaging for "Vintage Travel Soaps" should stand.
 */
export function suggestShelf(input: ShelfSortInput, availableShelves: Set<string>, fromAnyShelf = false): ShelfSuggestion {
  const scores = scoreShelves(input).filter(({ shelf }) => availableShelves.has(shelf));
  const [best, second] = scores;
  const current = scores.find(({ shelf }) => shelf === input.category);
  if (!best || best.score < moveThreshold) return { action: "keep", to: null, scores, reason: "no clear subject" };
  if (best.shelf === input.category) return { action: "keep", to: null, scores, reason: "already on the best shelf" };
  if (!generalShelves.has(input.category) && current && current.score >= 2) {
    return { action: "keep", to: null, scores, reason: `its subject also fits ${input.category}` };
  }
  if (second && second.score * 1.5 > best.score) {
    return { action: "unsure", to: best.shelf, scores, reason: `${best.shelf} or ${second.shelf}` };
  }
  const action = generalShelves.has(input.category) || fromAnyShelf ? "move" : "review";
  return { action, to: best.shelf, scores, reason: best.matched.join(", ") };
}
