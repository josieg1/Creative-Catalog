/**
 * Merges every item's collection type into the shared vocabulary
 * (Archive, Collection, Index, Directory, Gallery, Moodboard, Library,
 * Publication, Portfolio, Tool, Shop) so entries relate to each other.
 * Also removes the copy of the old type that was duplicated into Formats.
 *
 *   pnpm run collection-types:merge              # preview, nothing is saved
 *   pnpm run collection-types:merge -- --apply   # save the changes
 *
 * Needs DATABASE_URL (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { remapCollectionType } from "../lib/catalog-collection-types";
import { slug } from "../lib/catalog-facets";

const apply = process.argv.slice(2).includes("--apply");

async function main(): Promise<void> {
  const rows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      category: catalogItemsTable.category,
      collectionType: catalogItemsTable.collectionType,
      formats: catalogItemsTable.formats,
      tags: catalogItemsTable.tags,
    })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);

  const before = new Map<string, number>();
  const after = new Map<string, number>();
  const moves = new Map<string, number>();
  let changed = 0;
  let formatCopies = 0;
  for (const row of rows) {
    const result = remapCollectionType(row, slug);
    const oldLabel = row.collectionType?.trim() || "(none)";
    before.set(oldLabel, (before.get(oldLabel) ?? 0) + 1);
    after.set(result.collectionType!, (after.get(result.collectionType!) ?? 0) + 1);
    if (!result.changed) continue;
    changed += 1;
    formatCopies += row.formats.length - result.formats.length;
    if (oldLabel !== result.collectionType) moves.set(`${oldLabel} → ${result.collectionType}`, (moves.get(`${oldLabel} → ${result.collectionType}`) ?? 0) + 1);
    if (apply) {
      await db.update(catalogItemsTable)
        .set({ collectionType: result.collectionType, formats: result.formats, tags: result.tags })
        .where(eq(catalogItemsTable.id, row.id));
    }
  }

  const sorted = (map: Map<string, number>) => [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  console.log(`${rows.length} items${apply ? "" : " — preview only, nothing is saved"}\n`);
  console.log("How the old values map:");
  for (const [move, count] of sorted(moves)) console.log(`  ${String(count).padStart(4)}  ${move}`);
  console.log(`\nBefore: ${before.size} collection types · After: ${after.size}`);
  for (const [type, count] of sorted(after)) console.log(`  ${String(count).padStart(4)}  ${type}`);
  console.log(`\n${changed} items ${apply ? "updated" : "would change"}; ${formatCopies} duplicate copies ${apply ? "removed" : "would be removed"} from Formats.`);
  if (!apply && changed) console.log("Run again with --apply to save these.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
