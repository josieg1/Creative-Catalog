/**
 * Tidies the tags across the whole catalog so entries share more of them:
 * merges near-duplicates, splits compound tags into shared ones, and folds one-off
 * tags into broader shared tags (dropping descriptive one-offs with no match).
 *
 *   pnpm run tags:merge                              # preview, nothing is saved
 *   pnpm run tags:merge -- --keep-one-offs           # preview without dropping one-offs
 *   pnpm run tags:merge -- --apply                   # save
 *
 * Needs DATABASE_URL (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { slug } from "../lib/catalog-facets";
import { mergeableGroups, planTagMerge } from "../lib/catalog-tag-merge";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const keepOneOffs = args.has("--keep-one-offs");

async function main(): Promise<void> {
  const rows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      tags: catalogItemsTable.tags,
      topics: catalogItemsTable.topics,
      mediums: catalogItemsTable.mediums,
      formats: catalogItemsTable.formats,
      periods: catalogItemsTable.periods,
      places: catalogItemsTable.places,
      creators: catalogItemsTable.creators,
      sourceType: catalogItemsTable.sourceType,
      collectionType: catalogItemsTable.collectionType,
    })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);

  const plan = planTagMerge(rows, { slug, keepOneOffs });
  console.log(`${rows.length} items${apply ? "" : " — preview only, nothing is saved"}${keepOneOffs ? " · keeping one-off tags" : ""}\n`);

  for (const group of mergeableGroups) {
    const actions = plan.actions.filter((action) => action.group === group);
    if (!actions.length) continue;
    console.log(`${group.toUpperCase()}  ${plan.before[group]} tags → ${plan.after[group]}`);
    for (const action of actions.filter((a) => a.kind === "merge")) if (action.kind === "merge") console.log(`  merge  ${action.from.join(" / ")}  →  ${action.to}  (${action.entries})`);
    for (const action of actions.filter((a) => a.kind === "split")) if (action.kind === "split") console.log(`  split  ${action.from}  →  ${action.to.join(" + ")}`);
    for (const action of actions.filter((a) => a.kind === "fold")) if (action.kind === "fold") console.log(`  fold   ${action.from}  →  ${action.to}`);
    const drops = actions.filter((a) => a.kind === "drop").map((a) => a.from);
    if (drops.length) console.log(`  drop   ${drops.length} one-off tags: ${drops.join(", ")}`);
    console.log("");
  }

  if (apply) {
    for (const { row, next } of plan.updates) {
      await db.update(catalogItemsTable).set({
        tags: next.tags, topics: next.topics, mediums: next.mediums, formats: next.formats, periods: next.periods,
        places: next.places, creators: next.creators, sourceType: next.sourceType, collectionType: next.collectionType,
      }).where(eq(catalogItemsTable.id, row.id));
    }
  }
  const totalBefore = mergeableGroups.reduce((sum, group) => sum + plan.before[group], 0);
  const totalAfter = mergeableGroups.reduce((sum, group) => sum + plan.after[group], 0);
  console.log(`${totalBefore} distinct tags → ${totalAfter}. ${plan.updates.length} items ${apply ? "updated" : "would change"}.`);
  if (!apply && plan.updates.length) console.log("Run again with --apply to save (add --keep-one-offs to keep one-off tags).");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
