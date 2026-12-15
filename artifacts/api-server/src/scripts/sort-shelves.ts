/**
 * Puts Are.na channels on every shelf their subject fits, e.g. animation and motion
 * channels on Motion Design. Entries can sit on several shelves:
 * - a channel on a general shelf (Compilations, Moodboards/Directories) gets its best
 *   fit as its main shelf, and any other fitting shelves as extras;
 * - a channel already on a topical shelf keeps it and gains the other fitting shelves.
 *
 *   pnpm run shelves:sort                        # preview, keep general shelves as extras
 *   pnpm run shelves:sort -- --drop-general      # preview without general-shelf extras
 *   pnpm run shelves:sort -- --all               # check every entry, not just Are.na
 *   pnpm run shelves:sort -- --apply             # save
 *
 * Needs DATABASE_URL (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { catalogShelfDefinitions, catalogShelfGroupDefinitions } from "../lib/catalog-shelves";
import { isArenaUrl, planShelves } from "../lib/catalog-shelf-sort";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const everyEntry = args.has("--all");
const keepGeneral = !args.has("--drop-general");

async function main(): Promise<void> {
  const rows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      sourceUrl: catalogItemsTable.sourceUrl,
      description: catalogItemsTable.description,
      category: catalogItemsTable.category,
      extraCategories: catalogItemsTable.extraCategories,
      tags: catalogItemsTable.tags,
    })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);

  const shelves = new Set([
    ...catalogShelfDefinitions.map(({ name }) => name),
    ...catalogShelfGroupDefinitions.flatMap(({ shelves: names }) => names),
    ...rows.flatMap(({ category, extraCategories }) => [category, ...extraCategories]),
  ]);
  const candidates = everyEntry ? rows : rows.filter((row) => isArenaUrl(row.sourceUrl));
  console.log(`${candidates.length} ${everyEntry ? "entries" : "Are.na channels"} checked${apply ? "" : " — preview only, nothing is saved"}\n`);

  const byShelf = new Map<string, string[]>();
  const pendingUpdates: Array<{ id: number; category: string; extraCategories: string[] }> = [];
  let changed = 0;
  let moved = 0;
  let added = 0;
  for (const row of candidates) {
    const plan = planShelves(row, shelves, keepGeneral);
    if (!plan.main && !plan.add.length) continue;
    changed += 1;
    const matched = (shelf: string) => plan.scores.find((score) => score.shelf === shelf)?.matched.join(", ") ?? "";
    if (plan.main) {
      moved += 1;
      (byShelf.get(plan.main) ?? byShelf.set(plan.main, []).get(plan.main)!).push(`#${row.id} ${row.title}  · main shelf, was ${row.category} · matched: ${matched(plan.main)}`);
    }
    for (const shelf of plan.add) {
      added += 1;
      (byShelf.get(shelf) ?? byShelf.set(shelf, []).get(shelf)!).push(`#${row.id} ${row.title}  · also on, main shelf ${plan.main ?? row.category}${matched(shelf) ? ` · matched: ${matched(shelf)}` : ""}`);
    }
    if (apply) {
      const main = plan.main ?? row.category;
      const extras = [...new Set([...row.extraCategories, ...plan.add])].filter((name) => name !== main);
      pendingUpdates.push({ id: row.id, category: main, extraCategories: extras });
    }
  }

  for (const [shelf, lines] of [...byShelf].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`${shelf} (+${lines.length})`);
    for (const line of lines) console.log(`    ${line}`);
    console.log("");
  }
  if (apply && pendingUpdates.length) {
    await db.transaction(async (tx) => {
      for (const update of pendingUpdates) {
        await tx.update(catalogItemsTable)
          .set({ category: update.category, extraCategories: update.extraCategories })
          .where(eq(catalogItemsTable.id, update.id));
      }
    });
  }
  console.log(`${changed} ${everyEntry ? "entries" : "channels"} ${apply ? "updated" : "would change"}: ${moved} new main shelves, ${added} extra shelves added.`);
  if (!apply && changed) console.log("Run again with --apply to save.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
