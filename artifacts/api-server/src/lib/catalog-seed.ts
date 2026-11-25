import { count, eq } from "drizzle-orm";
import { catalogItemsTable, catalogStateTable, db } from "@workspace/db";
import seedItems from "../data/catalog-seed.json";
import { defaultCatalogTags } from "./catalog-tags";

export async function bootstrapCatalogSeed(): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .insert(catalogStateTable)
      .values({ id: 1, initialDataLoaded: false })
      .onConflictDoNothing();

    const [state] = await tx
      .select()
      .from(catalogStateTable)
      .where(eq(catalogStateTable.id, 1))
      .for("update");

    if (state.initialDataLoaded) return;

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
  });
}
