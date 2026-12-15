import { canonicalCatalogValues, catalogTagSlug } from "./catalog-vocabulary";

const categoryTags: Record<string, { topic: string; format: string }> = {
  "Creative Tools": { topic: "creative-tools", format: "design-tool" },
  Tools: { topic: "creative-tools", format: "creative-tool" },
  "Moving Image": { topic: "film-and-moving-image", format: "film-archive" },
  Ephemera: { topic: "print-culture", format: "print-ephemera" },
  Posters: { topic: "graphic-design", format: "poster" },
  "Advertising & Magazines": { topic: "advertising", format: "magazine" },
  "Cards & Stationery": { topic: "paper-goods", format: "stationery" },
  Fashion: { topic: "fashion", format: "fashion-archive" },
  Music: { topic: "music", format: "music-archive" },
  "Architecture & Interiors": { topic: "architecture-and-interiors", format: "photography" },
  Compilations: { topic: "visual-research", format: "archival-collection" },
  "Website Inspiration": { topic: "web-design", format: "website-gallery" },
  Packaging: { topic: "packaging", format: "product-packaging" },
  "Travel & Transit": { topic: "travel-and-transit", format: "transport-archive" },
  "Patterns & Motifs": { topic: "pattern-design", format: "pattern" },
  "Games, Toys & Kids": { topic: "play-and-childhood", format: "toy-and-game-archive" },
  Typography: { topic: "typography", format: "type-specimen" },
  Signs: { topic: "signage", format: "sign-archive" },
};

const sourceAliases: Array<[string, string]> = [
  ["are.na", "are-na"],
  ["movingimagearchive.com", "moving-image-archive"],
  ["constraint.systems", "constraint-systems"],
  ["gallery98.org", "gallery-98"],
  ["searchsystem.co", "search-system"],
  ["maxibestof.one", "maxi-best-of"],
  ["readymag.com", "readymag"],
  ["archive.org", "internet-archive"],
  ["flickr.com", "flickr"],
];

export function defaultCatalogTags(category: string, sourceUrl: string): string[] {
  const defaults = categoryTags[category] ?? {
    topic: catalogTagSlug(category) || "visual-culture",
    format: "archival-collection",
  };
  const hostname = new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, "");
  const isArena = /(^|\.)are\.na$/i.test(hostname);
  const source = sourceAliases.find(([domain]) => hostname === domain || hostname.endsWith(`.${domain}`))?.[1]
    ?? catalogTagSlug(hostname.split(".")[0] || "web");

  return [...new Set([
    ...(!isArena ? canonicalCatalogValues("topic", defaults.topic.replaceAll("-", " ")).map((value) => `topic:${catalogTagSlug(value)}`) : []),
    ...(isArena
      ? ["format:are-na-channel"]
      : canonicalCatalogValues("format", defaults.format.replaceAll("-", " ")).map((value) => `format:${catalogTagSlug(value)}`)),
    `source:${source}`,
  ])];
}
