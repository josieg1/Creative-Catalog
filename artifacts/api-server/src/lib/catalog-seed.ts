import { count, eq } from "drizzle-orm";
import { catalogItemsTable, catalogStateTable, db } from "@workspace/db";
import seedItems from "../data/catalog-seed.json";
import toolboxSeedItems from "../data/catalog-toolbox-seed.json";
import internetGeneratorsSeedItems from "../data/catalog-internet-generators-seed.json";
import ksaweryKomputerySeedItems from "../data/catalog-ksawery-komputery-seed.json";
import { defaultCatalogTags } from "./catalog-tags";

const toolboxCategory = "Tools";

function normalizeSourceUrl(sourceUrl: string): string {
  const url = new URL(sourceUrl);
  const host = url.host.toLowerCase().replace(/^www\./, "");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${host}${pathname}${url.search}${url.hash}`;
}

function getAreNaThumbnailUrl(imageKey: string): string {
  const imagePayload = {
    bucket: "arena_images",
    key: imageKey,
    edits: {
      resize: {
        width: 400,
        height: 400,
        fit: "inside",
        withoutEnlargement: true,
      },
      webp: { quality: 75 },
      jpeg: { quality: 75 },
      rotate: null,
    },
  };

  return `https://images.are.na/${Buffer.from(JSON.stringify(imagePayload)).toString("base64")}?bc=0`;
}

async function importToolboxEntries(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<void> {
  const existingRows = await tx
    .select({
      id: catalogItemsTable.id,
      sourceUrl: catalogItemsTable.sourceUrl,
      category: catalogItemsTable.category,
      imageUrl: catalogItemsTable.imageUrl,
      tags: catalogItemsTable.tags,
    })
    .from(catalogItemsTable);
  const existingByUrl = new Map(
    existingRows.map((row) => [normalizeSourceUrl(row.sourceUrl), row]),
  );
  const insertRows: Array<typeof catalogItemsTable.$inferInsert> = [];
  const processedUrls = new Set<string>();

  for (const item of toolboxSeedItems) {
    const urlKey = normalizeSourceUrl(item.sourceUrl);
    if (processedUrls.has(urlKey)) {
      throw new Error(`Duplicate source URL in Toolbox seed data: ${item.sourceUrl}`);
    }
    processedUrls.add(urlKey);

    const existing = existingByUrl.get(urlKey);
    const imageUrl = getAreNaThumbnailUrl(item.imageKey);
    const tags = [...new Set([
      ...(existing?.tags ?? []),
      ...defaultCatalogTags(toolboxCategory, item.sourceUrl),
    ])];

    if (existing) {
      await tx
        .update(catalogItemsTable)
        .set({
          title: item.title,
          sourceUrl: item.sourceUrl,
          category: toolboxCategory,
          imageUrl: existing.imageUrl ?? imageUrl,
          tags,
        })
        .where(eq(catalogItemsTable.id, existing.id));
      continue;
    }

    const newItem = {
      category: toolboxCategory,
      contributor: null,
      description: null,
      imageUrl,
      sourceUrl: item.sourceUrl,
      title: item.title,
      tags,
    };
    insertRows.push(newItem);
  }

  if (insertRows.length) {
    await tx.insert(catalogItemsTable).values(insertRows);
  }
}

async function importInternetGeneratorsEntries(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<void> {
  const existingRows = await tx
    .select({ sourceUrl: catalogItemsTable.sourceUrl })
    .from(catalogItemsTable);
  const existingUrls = new Set(
    existingRows.map((row) => normalizeSourceUrl(row.sourceUrl)),
  );
  const processedUrls = new Set<string>();
  const insertRows: Array<typeof catalogItemsTable.$inferInsert> = [];

  for (const item of internetGeneratorsSeedItems) {
    const urlKey = normalizeSourceUrl(item.sourceUrl);
    if (processedUrls.has(urlKey) || existingUrls.has(urlKey)) {
      continue;
    }
    processedUrls.add(urlKey);

    insertRows.push({
      category: toolboxCategory,
      contributor: null,
      description: null,
      imageUrl: getAreNaThumbnailUrl(item.imageKey),
      sourceUrl: item.sourceUrl,
      title: item.title,
      tags: defaultCatalogTags(toolboxCategory, item.sourceUrl),
    });
  }

  if (insertRows.length) {
    await tx.insert(catalogItemsTable).values(insertRows);
  }
}

async function importKsaweryKomputeryEntries(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
): Promise<void> {
  const existingRows = await tx
    .select({ sourceUrl: catalogItemsTable.sourceUrl })
    .from(catalogItemsTable);
  const existingUrls = new Set(
    existingRows.map((row) => normalizeSourceUrl(row.sourceUrl)),
  );
  const insertRows: Array<typeof catalogItemsTable.$inferInsert> = [];

  for (const item of ksaweryKomputerySeedItems) {
    const urlKey = normalizeSourceUrl(item.sourceUrl);
    if (existingUrls.has(urlKey)) continue;
    existingUrls.add(urlKey);

    insertRows.push({
      category: item.category,
      contributor: item.contributor ?? null,
      description: item.description ?? null,
      imageUrl: item.imageUrl ?? null,
      sourceUrl: item.sourceUrl,
      title: item.title,
      tags: defaultCatalogTags(item.category, item.sourceUrl),
    });
  }

  if (insertRows.length) {
    await tx.insert(catalogItemsTable).values(insertRows);
  }
}

export async function bootstrapCatalogSeed(): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .insert(catalogStateTable)
      .values({
        id: 1,
        initialDataLoaded: false,
        toolboxDataLoaded: false,
        internetGeneratorsDataLoaded: false,
      })
      .onConflictDoNothing();

    const [state] = await tx
      .select()
      .from(catalogStateTable)
      .where(eq(catalogStateTable.id, 1))
      .for("update");

    if (!state.initialDataLoaded) {
      const [existing] = await tx
        .select({ total: count() })
        .from(catalogItemsTable);

      if (existing.total === 0) {
        await tx.insert(catalogItemsTable).values(
          seedItems.map((item) => ({
            ...item,
            imageUrl: item.imageUrl ?? null,
            description: item.description ?? null,
            contributor: item.contributor ?? null,
            tags: defaultCatalogTags(item.category, item.sourceUrl),
          })),
        );
      }

      await tx
        .update(catalogStateTable)
        .set({ initialDataLoaded: true })
        .where(eq(catalogStateTable.id, 1));
    }

    if (!state.toolboxDataLoaded) {
      await importToolboxEntries(tx);
      await tx
        .update(catalogStateTable)
        .set({ toolboxDataLoaded: true })
        .where(eq(catalogStateTable.id, 1));
    }

    if (!state.internetGeneratorsDataLoaded) {
      await importInternetGeneratorsEntries(tx);
      await tx
        .update(catalogStateTable)
        .set({ internetGeneratorsDataLoaded: true })
        .where(eq(catalogStateTable.id, 1));
    }

    // Run on every startup so new source records import into populated databases too.
    // URL checks make this safe to repeat without changing existing catalog items.
    await importKsaweryKomputeryEntries(tx);
  });
}
