/**
 * Previews filler removal and flags descriptions that become empty or ambiguous.
 * Ambiguous text stays unchanged; even --apply skips those rows for manual review.
 *
 *   pnpm run descriptions:trim              # preview every change, nothing is saved
 *   pnpm run descriptions:trim -- --apply   # save the changes
 *
 * Descriptions that were only filler are cleared. Needs DATABASE_URL (run it on Replit).
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { trimDescriptionFiller } from "../lib/catalog-descriptions";

const apply = process.argv.slice(2).includes("--apply");

async function main(): Promise<void> {
  const rows = await db
    .select({ id: catalogItemsTable.id, title: catalogItemsTable.title, description: catalogItemsTable.description })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);
  const withText = rows.filter((row) => row.description?.trim());
  console.log(`${withText.length} of ${rows.length} items have a description${apply ? "" : " — preview only, nothing is saved"}\n`);

  let changed = 0;
  let review = 0;
  let skippedForReview = 0;
  let cleared = 0;
  let sentences = 0;
  const reasons = new Map<string, number>();
  for (const row of withText) {
    const result = trimDescriptionFiller(row.description);
    if (!result.changed && !result.reviewReasons.length) continue;
    if (result.changed) changed += 1;
    if (result.reviewReasons.length) review += 1;
    if (!result.description) cleared += 1;
    sentences += result.removed.length;
    for (const { reason } of result.removed) reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
    console.log(`#${row.id} ${row.title}`);
    for (const { sentence, reason } of result.removed) console.log(`   - cut (${reason}): ${sentence}`);
    console.log(`   old: ${JSON.stringify(row.description)}`);
    console.log(`   new: ${result.description === null ? "(cleared: nothing left but filler)" : JSON.stringify(result.description)}`);
    for (const reason of result.reviewReasons) console.log(`   ! review: ${reason}`);
    console.log("");
    const ambiguous = result.reviewReasons.some((reason) => reason.startsWith("Ambiguous:"));
    if (apply && result.changed && !ambiguous) {
      await db.update(catalogItemsTable).set({ description: result.description }).where(eq(catalogItemsTable.id, row.id));
    } else if (apply && ambiguous) {
      skippedForReview += 1;
    }
  }

  const breakdown = [...reasons].map(([reason, count]) => `${count} ${reason}`).join(" · ");
  console.log(`${changed} descriptions ${apply ? "trimmed" : "would be trimmed"} (${sentences} sentences cut${breakdown ? `: ${breakdown}` : ""}), ${cleared} ${apply ? "cleared" : "would be cleared"}, ${review} flagged for manual review${apply ? `, ${skippedForReview} ambiguous rows skipped` : ""}.`);
  if (!apply && changed) console.log("Run again with --apply to save safe changes; ambiguous rows stay unchanged.");
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
