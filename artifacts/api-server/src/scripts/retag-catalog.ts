/**
 * Plans shared tag and facet values for the full catalog. Preview is the default:
 *
 *   pnpm run catalog:retag
 *   pnpm run catalog:retag -- --apply
 *
 * The preview prints every changed row and each old/new tag and facet value.
 * Source-type and collection-type values are kept detailed and are never folded.
 */
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import { planCatalogRetag } from "../lib/catalog-retag";
import { catalogValueReviewDecisions } from "../lib/catalog-value-review";
import { catalogTagGroupPolicy, catalogVocabulary } from "../lib/catalog-vocabulary";

const apply = new Set(process.argv.slice(2)).has("--apply");

function display(value: unknown): string {
  return JSON.stringify(value);
}

function printListChange(label: string, before: string[], after: string[]): void {
  const removed = before.filter((value) => !after.includes(value));
  const added = after.filter((value) => !before.includes(value));
  if (removed.length || added.length) {
    console.log(`    ${label}: ${display(before)} → ${display(after)}`);
    if (removed.length) console.log(`      removed: ${removed.join(", ")}`);
    if (added.length) console.log(`      added:   ${added.join(", ")}`);
  }
}

async function main(): Promise<void> {
  const rows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      sourceUrl: catalogItemsTable.sourceUrl,
      category: catalogItemsTable.category,
      description: catalogItemsTable.description,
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

  const plan = planCatalogRetag(rows);
  console.log(`${rows.length} catalog entries · ${apply ? "APPLY REQUESTED" : "PREVIEW ONLY — no rows will be saved"}\n`);

  for (const [group, before] of Object.entries(plan.before)) {
    console.log(`${group}: ${before} distinct before → ${plan.after[group] ?? before} after`);
  }
  console.log("\nTAG POLICY:");
  for (const [group, policy] of Object.entries(catalogTagGroupPolicy)) console.log(`  ${group}: ${policy}`);
  console.log(`\nVocabulary groups: ${Object.entries(catalogVocabulary).map(([group, entries]) => `${group} (${entries.length} canonical values)`).join("; ")}`);
  console.log(`\nREVIEWED VALUE DECISIONS (${catalogValueReviewDecisions.length} values):`);
  for (const decision of catalogValueReviewDecisions) {
    const detail = decision.decision === "keep" ? "keep unchanged" : `${decision.decision} → ${decision.target}`;
    console.log(`  ${decision.group}: ${decision.value} — ${detail}`);
  }
  console.log(`\n${plan.updates.length} entries ${apply ? "will be updated" : "would change"}.\n`);

  for (const { row, next } of plan.updates) {
    console.log(`#${row.id} ${row.title}`);
    printListChange("tags", row.tags, next.tags);
    for (const key of ["topics", "mediums", "formats", "periods", "places", "creators"] as const) {
      printListChange(key, row[key], next[key]);
    }
    for (const key of ["sourceType", "collectionType"] as const) {
      if (row[key] !== next[key]) console.log(`    ${key}: ${display(row[key])} → ${display(next[key])}`);
    }
  }

  if (plan.nearDuplicates.length) {
    console.log("\nPOSSIBLE PLACE / CREATOR NEAR-DUPLICATES — preserved, not merged:");
    for (const finding of plan.nearDuplicates) {
      console.log(`  ${finding.group}: ${finding.values.join(" / ")}`);
    }
  }
  if (plan.unmappedValues.length) {
    console.log("\nUNREVIEWED TOPIC / MEDIUM / FORMAT VALUES — preserved unchanged:");
    for (const value of plan.unmappedValues) {
      console.log(`  ${value.group} (${value.entries} entries): ${value.value}`);
    }
  }
  if (plan.reviewedKeepValues.length) {
    console.log("\nREVIEWED DISTINCT VALUES — intentionally kept unchanged:");
    for (const value of plan.reviewedKeepValues) {
      console.log(`  ${value.group} (${value.entries} entries): ${value.value}`);
    }
  }

  if (apply) {
    await db.transaction(async (tx) => {
      for (const { row, next } of plan.updates) {
        await tx.update(catalogItemsTable).set({
          tags: next.tags,
          topics: next.topics,
          mediums: next.mediums,
          formats: next.formats,
          periods: next.periods,
          places: next.places,
          creators: next.creators,
          sourceType: next.sourceType,
          collectionType: next.collectionType,
        }).where(eq(catalogItemsTable.id, row.id));
      }
    });
    console.log(`\nSaved ${plan.updates.length} catalog entries.`);
  } else if (plan.updates.length) {
    console.log("\nNo database rows changed. Re-run with --apply only after reviewing this complete preview.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
