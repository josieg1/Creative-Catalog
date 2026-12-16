export type CatalogShelfDefinition = {
  id: string;
  name: string;
  legacyNames: string[];
  legacyIds?: string[];
  iconId?: string | null;
};

// Keep IDs unchanged when a shelf label changes. Add the previous label to
// legacyNames so bookmarks and existing item categories continue to resolve.
export const catalogShelfDefinitions: CatalogShelfDefinition[] = [
  { id: "advertising-magazines", name: "Advertising & Magazines", legacyNames: [] },
  { id: "art-direction", name: "Art Direction", legacyNames: [] },
  { id: "architecture-interiors", name: "Architecture & Interiors", legacyNames: [] },
  { id: "bodies-faces", name: "Bodies & Faces", legacyNames: [] },
  { id: "blog-roll", name: "Blog Roll", legacyNames: [] },
  { id: "cards-stationery", name: "Cards & Stationery", legacyNames: [] },
  { id: "compilations", name: "Compilations", legacyNames: [] },
  { id: "data-diagrams", name: "Data & Diagrams", legacyNames: [] },
  { id: "digital-interfaces", name: "Digital Interfaces", legacyNames: [] },
  { id: "digital-assets", name: "Digital Assets", legacyNames: [] },
  { id: "editorial-print", name: "Editorial & Print", legacyNames: [] },
  { id: "ephemera", name: "Ephemera", legacyNames: [] },
  { id: "fashion", name: "Fashion", legacyNames: [] },
  { id: "font-foundries", name: "Font Foundries", legacyNames: [] },
  { id: "games-toys-kids", name: "Games, Toys & Kids", legacyNames: [] },
  { id: "graphic-design", name: "Graphic Design", legacyNames: [] },
  { id: "illustration-collage", name: "Illustration & Collage", legacyNames: [] },
  { id: "layout-grids", name: "Layout & Grids", legacyNames: [] },
  { id: "logos-identity", name: "Logos & Identity", legacyNames: [] },
  { id: "moodboards-directories", name: "Moodboards/Directories", legacyNames: [] },
  { id: "motion-type-search", name: "Motion Type Search", legacyNames: [] },
  { id: "moving-image", name: "Moving Image", legacyNames: [] },
  { id: "music", name: "Music", legacyNames: [] },
  { id: "nature-landscape", name: "Nature & Landscape", legacyNames: [] },
  { id: "packaging", name: "Packaging", legacyNames: [] },
  { id: "patterns-motifs", name: "Patterns & Motifs", legacyNames: [] },
  { id: "photography", name: "Photography", legacyNames: [] },
  { id: "posters", name: "Posters", legacyNames: [] },
  { id: "signs", name: "Signs", legacyNames: [] },
  { id: "sports-movement", name: "Sports & Movement", legacyNames: [] },
  { id: "studios", name: "Studios", legacyNames: [] },
  { id: "3d-assets", name: "3D Assets", legacyNames: [] },
  { id: "travel-transit", name: "Travel & Transit", legacyNames: [] },
  { id: "tools", name: "Tools", legacyNames: ["Creative Tools"], legacyIds: ["creative-tools"] },
  { id: "typography", name: "Typography", legacyNames: [] },
  { id: "website-inspiration", name: "Website Inspiration", legacyNames: [] },
];

export type CatalogShelfGroupDefinition = { id: string; name: string; shelves: string[] };

// Groups shown in the browse panel, in display order. Shelves are matched by name
// (current or legacy, case-insensitive) so custom shelves without a fixed id can be
// grouped too. Any shelf not listed here falls into "Other".
export const catalogShelfGroupDefinitions: CatalogShelfGroupDefinition[] = [
  { id: "print-paper", name: "Print & Paper", shelves: ["Advertising & Magazines", "Cards & Stationery", "Editorial & Print", "Ephemera", "Packaging", "Posters", "Signs"] },
  { id: "design-type", name: "Design & Type", shelves: ["Art Direction", "Graphic Design", "Layout & Grids", "Logos & Identity", "Typography", "Font Foundries", "Illustration & Collage", "Patterns & Motifs", "Data & Diagrams"] },
  { id: "screen-motion", name: "Screen & Motion", shelves: ["Moving Image", "Motion Design", "Motion Type Search", "Digital Interfaces", "Digital Assets", "3D Assets", "Website Inspiration"] },
  { id: "art-space-stage", name: "Art, Space & Stage", shelves: ["Exhibitions", "Collectible Artworks", "Light Installations", "Live Visuals & Stage Design", "Architecture & Interiors"] },
  { id: "culture-everyday-life", name: "Culture & Everyday Life", shelves: ["Photography", "Fashion", "Music", "Games, Toys & Kids", "Sports & Movement", "Nature & Landscape", "Bodies & Faces", "Travel & Transit"] },
  { id: "tools-directories", name: "Tools & Directories", shelves: ["Tools", "Creative Tools", "Moodboards/Directories", "Studios", "Blog Roll", "Compilations"] },
];
export const otherShelfGroup = { id: "other", name: "Other" } as const;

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
  return shelves.find((shelf) => shelf.id === id || shelf.legacyIds?.includes(id));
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

/** The group a shelf belongs to, by its current or legacy name. */
export function getCatalogShelfGroup(
  shelfName: string,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
  groups: readonly CatalogShelfGroupDefinition[] = catalogShelfGroupDefinitions,
): { id: string; name: string; order: number } {
  const shelf = findCatalogShelfByLegacyName(shelfName, shelves);
  const names = new Set([shelfName, ...(shelf ? [shelf.name, ...shelf.legacyNames] : [])].map(normalizeLabel));
  const index = groups.findIndex((group) => group.shelves.some((name) => names.has(normalizeLabel(name))));
  return index >= 0
    ? { id: groups[index].id, name: groups[index].name, order: index }
    : { ...otherShelfGroup, order: groups.length };
}

/** Stored category names that belong to a group, or null when the group id is unknown. */
export function getCatalogGroupCategoryNames(
  groupId: string,
  storedCategoryNames: string[],
  groups: readonly CatalogShelfGroupDefinition[] = catalogShelfGroupDefinitions,
): string[] | null {
  if (groupId !== otherShelfGroup.id && !groups.some((group) => group.id === groupId)) return null;
  return storedCategoryNames.filter((name) => getCatalogShelfGroup(name, undefined, groups).id === groupId);
}

export function groupCatalogCategories(
  rows: Array<{ name: string; count: number }>,
  shelves: readonly CatalogShelfDefinition[] = catalogShelfDefinitions,
) {
  const grouped = new Map<string, { id: string; name: string; count: number; legacyNames: string[]; groupId: string; groupName: string; groupOrder: number; iconId: string | null }>();

  for (const row of rows) {
    const shelf = findCatalogShelfByLegacyName(row.name, shelves);
    const id = shelf?.id ?? getCatalogShelfIdForName(row.name, shelves);
    const existing = grouped.get(id);

    if (existing) {
      existing.count += row.count;
    } else {
      const group = getCatalogShelfGroup(shelf?.name ?? row.name, shelves);
      grouped.set(id, {
        id,
        name: shelf?.name ?? row.name,
        count: row.count,
        legacyNames: shelf?.legacyNames ?? [],
        groupId: group.id,
        groupName: group.name,
        groupOrder: group.order,
        iconId: shelf?.iconId ?? null,
      });
    }
  }

  // Ordered by group (display order), then shelf name.
  return [...grouped.values()]
    .sort((a, b) => a.groupOrder - b.groupOrder || a.name.localeCompare(b.name))
    .map(({ groupOrder: _groupOrder, ...category }) => category);
}

/** Normalize display names consistently for duplicate checks and database uniqueness. */
export function normalizeCatalogShelfName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeCatalogShelfNameKey(value: string): string {
  return normalizeCatalogShelfName(value).toLocaleLowerCase("en");
}
