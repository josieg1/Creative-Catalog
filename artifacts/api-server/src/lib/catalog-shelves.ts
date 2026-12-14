export type CatalogShelfDefinition = {
  id: string;
  name: string;
  legacyNames: string[];
};

// Keep IDs unchanged when a shelf label changes. Add the previous label to
// legacyNames so bookmarks and existing item categories continue to resolve.
export const catalogShelfDefinitions: CatalogShelfDefinition[] = [
  { id: "advertising-magazines", name: "Advertising & Magazines", legacyNames: [] },
  { id: "architecture-interiors", name: "Architecture & Interiors", legacyNames: [] },
  { id: "blog-roll", name: "Blog Roll", legacyNames: [] },
  { id: "cards-stationery", name: "Cards & Stationery", legacyNames: [] },
  { id: "compilations", name: "Compilations", legacyNames: [] },
  { id: "creative-tools", name: "Creative Tools", legacyNames: [] },
  { id: "data-diagrams", name: "Data & Diagrams", legacyNames: [] },
  { id: "digital-interfaces", name: "Digital Interfaces", legacyNames: [] },
  { id: "editorial-print", name: "Editorial & Print", legacyNames: [] },
  { id: "ephemera", name: "Ephemera", legacyNames: [] },
  { id: "fashion", name: "Fashion", legacyNames: [] },
  { id: "font-foundries", name: "Font Foundries", legacyNames: [] },
  { id: "games-toys-kids", name: "Games, Toys & Kids", legacyNames: [] },
  { id: "graphic-design", name: "Graphic Design", legacyNames: [] },
  { id: "illustration-collage", name: "Illustration & Collage", legacyNames: [] },
  { id: "moodboards-directories", name: "Moodboards/Directories", legacyNames: [] },
  { id: "motion-type-search", name: "Motion Type Search", legacyNames: [] },
  { id: "moving-image", name: "Moving Image", legacyNames: [] },
  { id: "music", name: "Music", legacyNames: [] },
  { id: "packaging", name: "Packaging", legacyNames: [] },
  { id: "patterns-motifs", name: "Patterns & Motifs", legacyNames: [] },
  { id: "photography", name: "Photography", legacyNames: [] },
  { id: "posters", name: "Posters", legacyNames: [] },
  { id: "signs", name: "Signs", legacyNames: [] },
  { id: "sports-movement", name: "Sports & Movement", legacyNames: [] },
  { id: "studios", name: "Studios", legacyNames: [] },
  { id: "travel-transit", name: "Travel & Transit", legacyNames: [] },
  { id: "tools", name: "Tools", legacyNames: [] },
  { id: "typography", name: "Typography", legacyNames: [] },
  { id: "website-inspiration", name: "Website Inspiration", legacyNames: [] },
];

function normalizeLabel(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en");
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hashLabel(value: string): string {
  let hash = 2166136261;
  for (const character of normalizeLabel(value)) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function findCatalogShelfById(
  id: string,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
): CatalogShelfDefinition | undefined {
  return shelves.find((shelf) => shelf.id === id);
}

export function findCatalogShelfByLegacyName(
  name: string,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
): CatalogShelfDefinition | undefined {
  const normalizedName = normalizeLabel(name);
  return shelves.find((shelf) => (
    normalizeLabel(shelf.name) === normalizedName ||
    shelf.legacyNames.some((legacyName) => normalizeLabel(legacyName) === normalizedName)
  ));
}

export function getCatalogShelfIdForName(
  name: string,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
): string {
  const knownShelf = findCatalogShelfByLegacyName(name, shelves);
  if (knownShelf) return knownShelf.id;
  return `custom-${slugify(name) || "shelf"}-${hashLabel(name)}`;
}

export function getCatalogShelfCategoryNames(
  shelfId: string,
  storedCategoryNames: string[],
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
): string[] | null {
  const knownShelf = findCatalogShelfById(shelfId, shelves);
  if (knownShelf) return [knownShelf.name, ...knownShelf.legacyNames];

  const matchingNames = storedCategoryNames.filter(
    (name) => getCatalogShelfIdForName(name, shelves) === shelfId,
  );
  return matchingNames.length ? matchingNames : null;
}

export function groupCatalogCategories(
  rows: Array<{ name: string; count: number }>,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
) {
  const grouped = new Map<string, { id: string; name: string; count: number; legacyNames: string[] }>();

  for (const row of rows) {
    const shelf = findCatalogShelfByLegacyName(row.name, shelves);
    const id = shelf?.id ?? getCatalogShelfIdForName(row.name, shelves);
    const existing = grouped.get(id);

    if (existing) {
      existing.count += row.count;
    } else {
      grouped.set(id, {
        id,
        name: shelf?.name ?? row.name,
        count: row.count,
        legacyNames: shelf?.legacyNames ?? [],
      });
    }
  }

  return [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name));
}
