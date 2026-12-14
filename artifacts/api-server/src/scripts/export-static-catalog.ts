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

type SeedItem = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl?: string | null;
  description?: string | null;
  contributor?: string | null;
};

type CatalogItem = Record<string, unknown> & { id: number };

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../../..");
const defaultOut = path.join(repoRoot, "artifacts/creative-catalog/public/catalog.json");
const seedPath = path.join(repoRoot, "artifacts/api-server/src/data/catalog-seed.json");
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

async function fromSeed(): Promise<CatalogItem[]> {
  const seed = JSON.parse(await readFile(seedPath, "utf8")) as SeedItem[];
  // Seeded rows share one insert timestamp (the API then orders them by title, then id),
  // so date them all to this export.
  const createdAt = new Date().toISOString();
  return seed.map((item, index) => ({
    id: index + 1,
    title: item.title,
    sourceUrl: item.sourceUrl,
    category: item.category,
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

async function main(): Promise<void> {
  const outFile = path.resolve(process.argv[2] ?? defaultOut);
  const apiUrl = process.env.CATALOG_API_URL?.trim();
  const source = apiUrl ? "live-api" : "seed";
  const items = apiUrl ? await fromLiveApi(apiUrl) : await fromSeed();
  if (items.length === 0) throw new Error("The catalog snapshot came back empty.");

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(
    outFile,
    JSON.stringify({ exportedAt: new Date().toISOString(), source, items }),
  );
  console.log(`Wrote ${items.length} items from ${source} to ${path.relative(repoRoot, outFile)}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
