/**
 * One-time, guarded replacement of production catalog rows with development rows.
 *
 * Requires:
 *   DATABASE_URL                 Development database (provided by Replit)
 *   PRODUCTION_DATABASE_URL      Production database connection saved as a secret
 *
 * Preview only:
 *   pnpm --filter @workspace/scripts run sync:catalog-production
 *
 * Apply only after verifying the production target and recovery settings:
 *   pnpm --filter @workspace/scripts run sync:catalog-production -- \
 *     --apply --pitr-confirmed \
 *     --confirm-source-count=<previewed-count> \
 *     --confirm-target-count=<previewed-count>
 *
 * This is intentionally not part of app startup, build, or publish.
 */
import { Pool, type PoolClient } from "pg";

const sourceUrl = process.env.DATABASE_URL;
const targetUrl = process.env.PRODUCTION_DATABASE_URL;
const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const pitrConfirmed = args.has("--pitr-confirmed");

const sourceCountConfirmation = readCountConfirmation("--confirm-source-count=");
const targetCountConfirmation = readCountConfirmation("--confirm-target-count=");

const itemColumns = [
  "id",
  "title",
  "source_url",
  "category",
  "extra_categories",
  "image_url",
  "description",
  "contributor",
  "tags",
  "topics",
  "mediums",
  "formats",
  "periods",
  "date_start",
  "date_end",
  "places",
  "creators",
  "source_type",
  "collection_type",
  "created_at",
] as const;

type CatalogRow = Record<(typeof itemColumns)[number], unknown>;
type CatalogStateRow = {
  id: number;
  initial_data_loaded: boolean;
  toolbox_data_loaded: boolean;
  internet_generators_data_loaded: boolean;
};

function readCountConfirmation(prefix: string): number | null {
  const value = process.argv.slice(2).find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
  if (value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${prefix.slice(2, -1)} must be a non-negative integer.`);
  }
  return parsed;
}

async function getDatabaseIdentity(client: PoolClient): Promise<{ name: string; address: string | null }> {
  const result = await client.query<{ name: string; address: string | null }>(
    "SELECT current_database() AS name, inet_server_addr()::text AS address",
  );
  return result.rows[0];
}

async function assertRequiredTableColumns(client: PoolClient, table: string, required: string[]): Promise<void> {
  const result = await client.query<{ column_name: string }>(
    "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1",
    [table],
  );
  const available = new Set(result.rows.map(({ column_name }) => column_name));
  const missing = required.filter((column) => !available.has(column));
  if (missing.length) {
    throw new Error(`Production table ${table} is missing required columns: ${missing.join(", ")}. Publish the schema changes first.`);
  }
}

function valuesForRows(rows: CatalogRow[]): { placeholders: string; values: unknown[] } {
  const values: unknown[] = [];
  const placeholders = rows.map((row, rowIndex) => {
    const rowPlaceholders = itemColumns.map((column, columnIndex) => {
      values.push(row[column]);
      return `$${rowIndex * itemColumns.length + columnIndex + 1}`;
    });
    return `(${rowPlaceholders.join(", ")})`;
  });
  return { placeholders: placeholders.join(", "), values };
}

async function replaceCatalog(
  targetClient: PoolClient,
  rows: CatalogRow[],
  states: CatalogStateRow[],
  targetCount: number,
): Promise<void> {
  await targetClient.query("BEGIN");
  try {
    await targetClient.query("LOCK TABLE catalog_items, catalog_state IN ACCESS EXCLUSIVE MODE");
    const lockedCountResult = await targetClient.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM catalog_items",
    );
    const lockedCount = Number(lockedCountResult.rows[0].total);
    if (lockedCount !== targetCount) {
      throw new Error(`Production row count changed after preview (${targetCount} → ${lockedCount}). Run a new preview before applying.`);
    }

    await targetClient.query("DELETE FROM catalog_items");
    const batchSize = 200;
    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const batch = rows.slice(offset, offset + batchSize);
      const { placeholders, values } = valuesForRows(batch);
      await targetClient.query(
        `INSERT INTO catalog_items (${itemColumns.join(", ")}) VALUES ${placeholders}`,
        values,
      );
    }

    await targetClient.query(
      `INSERT INTO catalog_state (id, initial_data_loaded, toolbox_data_loaded, internet_generators_data_loaded)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET
         initial_data_loaded = EXCLUDED.initial_data_loaded,
         toolbox_data_loaded = EXCLUDED.toolbox_data_loaded,
         internet_generators_data_loaded = EXCLUDED.internet_generators_data_loaded`,
      states.flatMap((state) => [
        state.id,
        state.initial_data_loaded,
        state.toolbox_data_loaded,
        state.internet_generators_data_loaded,
      ]),
    );

    await targetClient.query(
      `SELECT setval(
        pg_get_serial_sequence('public.catalog_items', 'id'),
        COALESCE(MAX(id), 1),
        COUNT(*) > 0
      ) FROM catalog_items`,
    );

    const verifyResult = await targetClient.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM catalog_items",
    );
    const verifiedCount = Number(verifyResult.rows[0].total);
    if (verifiedCount !== rows.length) {
      throw new Error(`Post-copy verification failed: expected ${rows.length} rows, found ${verifiedCount}.`);
    }

    await targetClient.query("COMMIT");
  } catch (error) {
    await targetClient.query("ROLLBACK");
    throw error;
  }
}

async function main(): Promise<void> {
  if (!sourceUrl) throw new Error("DATABASE_URL is required for the development source.");
  if (!targetUrl) {
    throw new Error("PRODUCTION_DATABASE_URL is required. Add the production connection string through Replit Secrets; do not paste it into chat.");
  }
  if (sourceUrl === targetUrl) {
    throw new Error("Source and target connection strings are identical. Refusing to write.");
  }
  if (apply && !pitrConfirmed) {
    throw new Error("Before applying, verify production recovery settings and pass --pitr-confirmed.");
  }
  if (apply && (sourceCountConfirmation === null || targetCountConfirmation === null)) {
    throw new Error("Apply requires --confirm-source-count and --confirm-target-count from a fresh preview.");
  }
  if (!apply && (pitrConfirmed || sourceCountConfirmation !== null || targetCountConfirmation !== null)) {
    throw new Error("Confirmation flags are only valid with --apply.");
  }

  const source = new Pool({ connectionString: sourceUrl, max: 2 });
  const target = new Pool({ connectionString: targetUrl, max: 2 });
  const sourceClient = await source.connect();
  const targetClient = await target.connect();

  try {
    const [sourceIdentity, targetIdentity] = await Promise.all([
      getDatabaseIdentity(sourceClient),
      getDatabaseIdentity(targetClient),
    ]);
    if (sourceIdentity.name === targetIdentity.name && sourceIdentity.address === targetIdentity.address) {
      throw new Error("Source and target appear to be the same database. Refusing to write.");
    }

    await assertRequiredTableColumns(targetClient, "catalog_items", [...itemColumns]);
    await assertRequiredTableColumns(targetClient, "catalog_state", [
      "id",
      "initial_data_loaded",
      "toolbox_data_loaded",
      "internet_generators_data_loaded",
    ]);

    await sourceClient.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    let sourceRows: CatalogRow[];
    let sourceStates: CatalogStateRow[];
    try {
      const [itemsResult, stateResult] = await Promise.all([
        sourceClient.query<CatalogRow>(`SELECT ${itemColumns.join(", ")} FROM catalog_items ORDER BY id`),
        sourceClient.query<CatalogStateRow>(
          `SELECT id, initial_data_loaded, toolbox_data_loaded, internet_generators_data_loaded
           FROM catalog_state ORDER BY id`,
        ),
      ]);
      sourceRows = itemsResult.rows;
      sourceStates = stateResult.rows;
      await sourceClient.query("COMMIT");
    } catch (error) {
      await sourceClient.query("ROLLBACK");
      throw error;
    }

    if (!sourceRows.length) throw new Error("Development catalog is empty. Refusing to replace production.");
    if (!sourceStates.some((state) => state.id === 1)) {
      throw new Error("Development catalog state row 1 is missing. Refusing to replace production.");
    }

    const targetCountResult = await targetClient.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM catalog_items",
    );
    const targetCount = Number(targetCountResult.rows[0].total);

    console.log(`Source database: ${sourceIdentity.name} (${sourceRows.length} catalog rows)`);
    console.log(`Target database: ${targetIdentity.name} (${targetCount} catalog rows)`);
    console.log("Target connection details are not printed.");

    if (!apply) {
      console.log("Preview only. No data was changed.");
      console.log(
        `To replace production, first confirm its recovery point, then rerun with --apply --pitr-confirmed --confirm-source-count=${sourceRows.length} --confirm-target-count=${targetCount}.`,
      );
      return;
    }

    if (sourceCountConfirmation !== sourceRows.length) {
      throw new Error(`Development now contains ${sourceRows.length} rows, not the confirmed ${sourceCountConfirmation}. Preview again.`);
    }
    if (targetCountConfirmation !== targetCount) {
      throw new Error(`Production now contains ${targetCount} rows, not the confirmed ${targetCountConfirmation}. Preview again.`);
    }

    await replaceCatalog(targetClient, sourceRows, sourceStates, targetCount);
    console.log(`Production catalog replaced and verified: ${sourceRows.length} rows.`);
  } finally {
    sourceClient.release();
    targetClient.release();
    await Promise.all([source.end(), target.end()]);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
