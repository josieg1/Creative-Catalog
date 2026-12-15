/**
 * Checks catalog archive URLs, distinguishes confirmed missing pages from
 * redirects, anti-bot blocks, and transient errors, and searches for working
 * replacements before recommending removal.
 *
 *   pnpm run links:check                                          # preview only
 *   pnpm run links:check -- --report docs/catalog-broken-links-report.md
 *   pnpm run links:check -- --limit 50                            # sample first 50 items
 *   pnpm run links:check -- --id 123                              # check one item
 *   pnpm run links:check -- --apply                               # save high-confidence replacements only
 *
 * Entries without a high-confidence replacement stay unchanged for owner review.
 */
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { catalogItemsTable, db, pool } from "@workspace/db";
import {
  findWorkingReplacement,
  formatLinkAuditMarkdown,
  probeCatalogUrl,
  type LinkAuditEntry,
} from "../lib/catalog-links";

const argv = process.argv.slice(2);
const apply = argv.includes("--apply");
const noWayback = argv.includes("--no-wayback");

function readFlagValue(flag: string): string | null {
  const index = argv.indexOf(flag);
  if (index === -1 || index + 1 >= argv.length) return null;
  return argv[index + 1];
}

const reportPathArg = readFlagValue("--report");
const reportPath = reportPathArg ? resolve(process.env.INIT_CWD ?? process.cwd(), reportPathArg) : null;
const limitRaw = readFlagValue("--limit");
const idRaw = readFlagValue("--id");
const concurrencyRaw = readFlagValue("--concurrency");
const limit = limitRaw ? Math.max(1, Number.parseInt(limitRaw, 10)) : null;
const singleId = idRaw ? Number.parseInt(idRaw, 10) : null;
const concurrency = concurrencyRaw ? Math.min(20, Math.max(1, Number.parseInt(concurrencyRaw, 10))) : 10;

async function main(): Promise<void> {
  const allRows = await db
    .select({
      id: catalogItemsTable.id,
      title: catalogItemsTable.title,
      category: catalogItemsTable.category,
      sourceUrl: catalogItemsTable.sourceUrl,
    })
    .from(catalogItemsTable)
    .orderBy(catalogItemsTable.id);

  let rows = allRows;
  if (singleId != null && Number.isFinite(singleId)) {
    rows = rows.filter((row) => row.id === singleId);
  } else if (limit != null && Number.isFinite(limit)) {
    rows = rows.slice(0, limit);
  }

  console.log(
    `Checking ${rows.length} of ${allRows.length} catalog archive URLs (concurrency ${concurrency})${apply ? "" : " — preview only, nothing is saved"}`,
  );

  const entries: LinkAuditEntry[] = new Array(rows.length);
  let next = 0;
  let completed = 0;

  const worker = async () => {
    while (next < rows.length) {
      const index = next++;
      const row = rows[index];
      const check = await probeCatalogUrl(row.sourceUrl);
      const replacement =
        check.status === "confirmed_missing"
          ? await findWorkingReplacement(row.sourceUrl, { checkWayback: !noWayback })
          : null;
      entries[index] = {
        id: row.id,
        title: row.title,
        category: row.category,
        sourceUrl: row.sourceUrl,
        check,
        replacement,
      };
      completed += 1;
      if (completed % 25 === 0 || completed === rows.length) {
        process.stdout.write(`\r${completed}/${rows.length} checked`);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, rows.length)) }, worker));
  process.stdout.write("\n");

  const highConfidenceFixes = entries.filter(
    (entry) => entry.check.status === "confirmed_missing" && entry.replacement?.confidence === "high",
  );

  if (apply && highConfidenceFixes.length) {
    await db.transaction(async (tx) => {
      for (const entry of highConfidenceFixes) {
        await tx
          .update(catalogItemsTable)
          .set({ sourceUrl: entry.replacement!.url })
          .where(eq(catalogItemsTable.id, entry.id));
      }
    });
  }

  const markdown = formatLinkAuditMarkdown(entries);
  if (reportPath) {
    await writeFile(reportPath, `${markdown}\n`, "utf8");
    console.log(`Wrote reviewable report to ${reportPath}`);
  } else {
    console.log(`\n${markdown}`);
  }

  const count = (status: LinkAuditEntry["check"]["status"]) =>
    entries.filter((entry) => entry.check.status === status).length;
  const reviewLeads = entries.filter(
    (entry) => entry.check.status === "confirmed_missing" && entry.replacement?.confidence === "review",
  ).length;
  const noReplacement = entries.filter(
    (entry) => entry.check.status === "confirmed_missing" && !entry.replacement,
  ).length;

  console.log(
    `\nSummary: ${count("ok")} ok · ${count("redirected")} redirected · ${count("blocked")} blocked · ${count("transient")} transient · ${count("confirmed_missing")} confirmed missing (${highConfidenceFixes.length} direct replacements${apply ? " applied" : ""}, ${reviewLeads} review leads, ${noReplacement} needing owner review before removal).`,
  );
  if (!apply && highConfidenceFixes.length) {
    console.log("Run again with --apply to save high-confidence replacements; all other entries stay unchanged.");
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
