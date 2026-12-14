/**
 * Finds thumbnails for catalog items, preferring animated GIFs.
 *
 *   pnpm run thumbnails:backfill                    # preview: items with no thumbnail
 *   pnpm run thumbnails:backfill -- --gifs          # preview: also items whose thumbnail isn't a GIF
 *   pnpm run thumbnails:backfill -- --apply         # save the changes
 *   pnpm run thumbnails:backfill -- --gifs --apply
 *
 * With --gifs, an existing thumbnail is only replaced when the page offers a GIF.
 * Needs DATABASE_URL and outbound internet access (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { isGifUrl } from "../lib/catalog-images";
import { inspectCatalogImage } from "../lib/catalog-inspector";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const preferGifs = args.has("--gifs");
const concurrency = 3;

type Row = { id: number; title: string; sourceUrl: string; imageUrl: string | null };
type Outcome = { row: Row; imageUrl: string | null; error?: string };

async function main(): Promise<void> {
  const rows: Row[] = await db
    .select({ id: catalogItemsTable.id, title: catalogItemsTable.title, sourceUrl: catalogItemsTable.sourceUrl, imageUrl: catalogItemsTable.imageUrl })
    .from(catalogItemsTable);
  const targets = rows.filter((row) => !row.imageUrl || (preferGifs && !isGifUrl(row.imageUrl)));
  console.log(`${targets.length} of ${rows.length} items to check${preferGifs ? " (missing or non-GIF thumbnails)" : " (missing thumbnails)"}${apply ? "" : " — preview only, nothing is saved"}`);

  const outcomes: Outcome[] = [];
  let next = 0;
  const worker = async () => {
    while (next < targets.length) {
      const row = targets[next++];
      try {
        outcomes.push({ row, imageUrl: await inspectCatalogImage(row.sourceUrl) });
      } catch (error) {
        outcomes.push({ row, imageUrl: null, error: error instanceof Error ? error.message : String(error) });
      }
      process.stdout.write(`\r${outcomes.length}/${targets.length} checked`);
    }
  };
  await Promise.all(Array.from({ length: concurrency }, worker));
  process.stdout.write("\n");

  const changes = outcomes.filter(({ row, imageUrl }) => (
    imageUrl && imageUrl !== row.imageUrl && (!row.imageUrl || isGifUrl(imageUrl))
  ));
  for (const { row, imageUrl } of changes) {
    console.log(`${isGifUrl(imageUrl!) ? "GIF " : "    "} #${row.id} ${row.title}\n      ${row.imageUrl ? `${row.imageUrl}\n    → ` : "→ "}${imageUrl}`);
    if (apply) await db.update(catalogItemsTable).set({ imageUrl }).where(eq(catalogItemsTable.id, row.id));
  }

  const failed = outcomes.filter((outcome) => outcome.error);
  const noneFound = outcomes.filter((outcome) => !outcome.error && !outcome.row.imageUrl && !outcome.imageUrl);
  const gifs = changes.filter(({ imageUrl }) => isGifUrl(imageUrl!)).length;
  console.log(`\n${changes.length} thumbnails ${apply ? "saved" : "found"} (${gifs} GIFs) · ${noneFound.length} pages had no usable image · ${failed.length} pages couldn't be read`);
  for (const { row, error } of failed) console.log(`  could not read #${row.id} ${row.sourceUrl}: ${error}`);
  if (!apply && changes.length) console.log("\nRun again with --apply to save these.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
