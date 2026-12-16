/**
 * Writes the catalog snapshot that the GitHub Pages build serves in place of the API.
 *
 * - With CATALOG_API_URL set (e.g. https://your-app.replit.app), every item is pulled
 *   from that live API, so the snapshot matches what the app currently shows.
 * - Without it, the snapshot is built from the repo's seed file, the same way the
 *   API server fills an empty database on first start.
 *
 * Usage: pnpm run export:static-catalog [outFile]
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultCatalogTags } from "../lib/catalog-tags";
import { getCatalogShelfIdForName, groupCatalogCategories } from "../lib/catalog-shelves";

type SeedItem = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl?: string | null;
  description?: string | null;
  contributor?: string | null;
};

type ArenaSeedItem = { title: string; sourceUrl: string; imageKey: string };

type CatalogCategory = {
  id: string;
  name: string;
  count: number;
  legacyNames: string[];
  groupId: string;
  groupName: string;
  groupCount?: number;
  iconId: string | null;
};
type CatalogItem = Record<string, unknown> & { id: number; category: string; extraCategories?: string[] };

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");
const defaultOut = path.join(repoRoot, "artifacts/creative-catalog/public/catalog.json");
const dataDir = path.join(repoRoot, "artifacts/api-server/src/data");
const toolsCategory = "Tools";

// Mirrors catalog-seed.ts, which can't be imported here because it needs a database.
function normalizeSourceUrl(sourceUrl: string): string {
  const url = new URL(sourceUrl);
  const host = url.host.toLowerCase().replace(/^www\./, "");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${host}${pathname}${url.search}${url.hash}`;
}

function getAreNaThumbnailUrl(imageKey: string): string {
  const payload = {
    bucket: "arena_images",
    key: imageKey,
    edits: {
      resize: { width: 400, height: 400, fit: "inside", withoutEnlargement: true },
      webp: { quality: 75 },
      jpeg: { quality: 75 },
      rotate: null,
    },
  };
  return `https://images.are.na/${Buffer.from(JSON.stringify(payload)).toString("base64")}?bc=0`;
}

async function readSeed<T>(file: string): Promise<T[]> {
  return JSON.parse(await readFile(path.join(dataDir, file), "utf8")) as T[];
}
const pageSize = 500;

async function fromLiveApi(baseUrl: string): Promise<CatalogItem[]> {
  const root = baseUrl.replace(/\/+$/, "");
  const items: CatalogItem[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const url = `${root}/api/catalog/items?limit=${pageSize}&offset=${offset}`;
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`GET ${url} failed with ${res.status}`);
    const page = (await res.json()) as CatalogItem[];
    items.push(...page);
    if (page.length < pageSize) break;
  }
  return items;
}

async function categoriesFromLiveApi(baseUrl: string): Promise<CatalogCategory[]> {
  const url = `${baseUrl.replace(/\/+$/, "")}/api/catalog/categories`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} failed with ${res.status}`);
  return await res.json() as CatalogCategory[];
}

async function fromSeed(): Promise<CatalogItem[]> {
  const rows: SeedItem[] = [...await readSeed<SeedItem>("catalog-seed.json")];
  const byUrl = new Map(rows.map((row, index) => [normalizeSourceUrl(row.sourceUrl), index]));
  const addArena = (items: ArenaSeedItem[], replaceExisting: boolean) => {
    for (const item of items) {
      const key = normalizeSourceUrl(item.sourceUrl);
      const existing = byUrl.get(key);
      const row: SeedItem = { title: item.title, sourceUrl: item.sourceUrl, category: toolsCategory, imageUrl: getAreNaThumbnailUrl(item.imageKey) };
      if (existing !== undefined) {
        if (replaceExisting) rows[existing] = { ...rows[existing], title: item.title, sourceUrl: item.sourceUrl, category: toolsCategory, imageUrl: rows[existing].imageUrl ?? row.imageUrl };
        continue;
      }
      byUrl.set(key, rows.push(row) - 1);
    }
  };
  addArena(await readSeed<ArenaSeedItem>("catalog-toolbox-seed.json"), true);
  addArena(await readSeed<ArenaSeedItem>("catalog-internet-generators-seed.json"), false);
  for (const item of await readSeed<SeedItem>("catalog-ksawery-komputery-seed.json")) {
    const key = normalizeSourceUrl(item.sourceUrl);
    if (byUrl.has(key)) continue;
    byUrl.set(key, rows.push(item) - 1);
  }

  // Seeded rows share one insert timestamp (the API then orders them by title, then id),
  // so date them all to this export.
  const createdAt = new Date().toISOString();
  return rows.map((item, index) => ({
    id: index + 1,
    title: item.title,
    sourceUrl: item.sourceUrl,
    category: item.category,
    extraCategories: [],
    imageUrl: item.imageUrl ?? null,
    description: item.description ?? null,
    contributor: item.contributor ?? null,
    tags: defaultCatalogTags(item.category, item.sourceUrl),
    topics: [],
    mediums: [],
    formats: [],
    periods: [],
    dateStart: null,
    dateEnd: null,
    places: [],
    creators: [],
    sourceType: null,
    collectionType: null,
    createdAt,
  }));
}

/** Shelves as GET /catalog/categories returns them, plus the category names behind each shelf. */
function shelvesFor(items: CatalogItem[], currentCategories?: CatalogCategory[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const name of new Set([item.category, ...(item.extraCategories ?? [])])) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const categories = currentCategories ?? groupCatalogCategories([...counts].map(([name, count]) => ({ name, count })));
  const shelfCategoryNames: Record<string, string[]> = {};
  for (const name of counts.keys()) {
    const category = categories.find((shelf) => shelf.name === name || shelf.legacyNames.includes(name));
    (shelfCategoryNames[category?.id ?? getCatalogShelfIdForName(name)] ??= []).push(name);
  }
  for (const category of categories) {
    shelfCategoryNames[category.id] ??= [category.name, ...category.legacyNames];
  }
  return { categories, shelfCategoryNames };
}

async function main(): Promise<void> {
  const outFile = path.resolve(process.argv[2] ?? defaultOut);
  const apiUrl = process.env.CATALOG_API_URL?.trim();
  const source = apiUrl ? "live-api" : "seed";
  const items = apiUrl ? await fromLiveApi(apiUrl) : await fromSeed();
  const categories = apiUrl ? await categoriesFromLiveApi(apiUrl) : undefined;
  if (items.length === 0) throw new Error("The catalog snapshot came back empty.");

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(
    outFile,
    JSON.stringify({ exportedAt: new Date().toISOString(), source, items, ...shelvesFor(items, categories) }),
  );
  console.log(`Wrote ${items.length} items from ${source} to ${path.relative(repoRoot, outFile)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
