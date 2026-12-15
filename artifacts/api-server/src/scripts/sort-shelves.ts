/**
 * Moves Are.na channels onto the topical shelf that fits them, e.g. animation and
 * motion channels into Motion Design. Channels on a general shelf (Compilations,
 * Moodboards/Directories) move whenever a topical shelf clearly fits. Channels on
 * another shelf that seems wrong for them are listed for review, not moved, unless
 * --from-any-shelf is given. Close calls are listed, not moved.
 *
 *   pnpm run shelves:sort                          # preview, nothing is saved
 *   pnpm run shelves:sort -- --from-any-shelf      # also move off topical shelves
 *   pnpm run shelves:sort -- --all                 # consider every entry, not just Are.na
 *   pnpm run shelves:sort -- --apply               # save the moves
 *
 * Needs DATABASE_URL (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { catalogShelfDefinitions, catalogShelfGroupDefinitions } from "../lib/catalog-shelves";
import { isArenaUrl, suggestShelf } from "../lib/catalog-shelf-sort";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const everyEntry = args.has("--all");
const fromAnyShelf = args.has("--from-any-shelf");

async function main(): Promise<void> {
  const rows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      sourceUrl: catalogItemsTable.sourceUrl,
      description: catalogItemsTable.description,
      category: catalogItemsTable.category,
      tags: catalogItemsTable.tags,
    })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);

  const shelves = new Set([
    ...catalogShelfDefinitions.map(({ name }) => name),
    ...catalogShelfGroupDefinitions.flatMap(({ shelves: names }) => names),
    ...rows.map(({ category }) => category),
  ]);
  const candidates = everyEntry ? rows : rows.filter((row) => isArenaUrl(row.sourceUrl));
  console.log(`${candidates.length} ${everyEntry ? "entries" : "Are.na channels"} checked${apply ? "" : " — preview only, nothing is saved"}\n`);

  const moves = new Map<string, Array<{ id: number; title: string; from: string; reason: string }>>();
  const unsure: string[] = [];
  const review: string[] = [];
  for (const row of candidates) {
    const result = suggestShelf(row, shelves, fromAnyShelf);
    if (result.action === "review") review.push(`  #${row.id} ${row.title}: ${row.category} → ${result.to} (matched: ${result.reason})`);
    if (result.action === "unsure") unsure.push(`  #${row.id} ${row.title} (${row.category}): ${result.reason}`);
    if (result.action !== "move" || !result.to) continue;
    (moves.get(result.to) ?? moves.set(result.to, []).get(result.to)!).push({ id: row.id, title: row.title, from: row.category, reason: result.reason });
    if (apply) await db.update(catalogItemsTable).set({ category: result.to }).where(eq(catalogItemsTable.id, row.id));
  }

  let moved = 0;
  for (const [shelf, items] of [...moves].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`→ ${shelf} (${items.length})`);
    for (const item of items) console.log(`    #${item.id} ${item.title}  · from ${item.from} · matched: ${item.reason}`);
    console.log("");
    moved += items.length;
  }
  if (review.length) console.log(`On a topical shelf but may fit better elsewhere, not moved (${review.length}) — add --from-any-shelf to move these:\n${review.join("\n")}\n`);
  if (unsure.length) console.log(`Close calls, not moved (${unsure.length}):\n${unsure.join("\n")}\n`);
  console.log(`${moved} ${apply ? "moved" : "would move"} · ${unsure.length} close calls left for you.`);
  if (!apply && moved) console.log("Run again with --apply to save these moves.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
