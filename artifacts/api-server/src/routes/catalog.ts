import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateCatalogItemBody,
  CreateCatalogItemResponse,
  DeleteCatalogItemParams,
  GetCatalogCategoriesResponse,
  GetCatalogItemParams,
  GetCatalogItemResponse,
  GetCatalogItemsQueryParams,
  GetCatalogItemsResponse,
  GetCatalogSummaryResponse,
  UpdateCatalogItemBody,
  UpdateCatalogItemParams,
  UpdateCatalogItemResponse,
} from "@workspace/api-zod";
import { catalogItemsTable, db } from "@workspace/db";

const router: IRouter = Router();

router.get("/catalog/items", async (req, res): Promise<void> => {
  const parsed = GetCatalogItemsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions = [];
  if (parsed.data.category) {
    conditions.push(eq(catalogItemsTable.category, parsed.data.category));
  }
  if (parsed.data.search?.trim()) {
    const pattern = `%${parsed.data.search.trim()}%`;
    conditions.push(
      or(
        ilike(catalogItemsTable.title, pattern),
        ilike(catalogItemsTable.category, pattern),
        ilike(catalogItemsTable.description, pattern),
        ilike(catalogItemsTable.contributor, pattern),
      ),
    );
  }

  const items = await db
    .select()
    .from(catalogItemsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(catalogItemsTable.createdAt), asc(catalogItemsTable.title))
    .limit(parsed.data.limit ?? 500);

  res.json(GetCatalogItemsResponse.parse(items));
});

router.post("/catalog/items", async (req, res): Promise<void> => {
  const parsed = CreateCatalogItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db
    .insert(catalogItemsTable)
    .values({
      ...parsed.data,
      imageUrl: parsed.data.imageUrl ?? null,
      description: parsed.data.description ?? null,
      contributor: parsed.data.contributor ?? null,
    })
    .returning();
  res.status(201).json(CreateCatalogItemResponse.parse(item));
});

router.get("/catalog/items/:id", async (req, res): Promise<void> => {
  const params = GetCatalogItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db
    .select()
    .from(catalogItemsTable)
    .where(eq(catalogItemsTable.id, params.data.id));
  if (!item) {
    res.status(404).json({ error: "Catalog item not found" });
    return;
  }
  res.json(GetCatalogItemResponse.parse(item));
});

router.patch("/catalog/items/:id", async (req, res): Promise<void> => {
  const params = UpdateCatalogItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCatalogItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (Object.keys(parsed.data).length === 0) {
    res.status(400).json({ error: "Provide at least one field to update." });
    return;
  }

  const [item] = await db
    .update(catalogItemsTable)
    .set(parsed.data)
    .where(eq(catalogItemsTable.id, params.data.id))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Catalog item not found" });
    return;
  }
  res.json(UpdateCatalogItemResponse.parse(item));
});

router.delete("/catalog/items/:id", async (req, res): Promise<void> => {
  const params = DeleteCatalogItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db
    .delete(catalogItemsTable)
    .where(eq(catalogItemsTable.id, params.data.id))
    .returning({ id: catalogItemsTable.id });
  if (!item) {
    res.status(404).json({ error: "Catalog item not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/catalog/categories", async (_req, res): Promise<void> => {
  const categories = await db
    .select({
      name: catalogItemsTable.category,
      count: sql<number>`count(*)::int`,
    })
    .from(catalogItemsTable)
    .groupBy(catalogItemsTable.category)
    .orderBy(asc(catalogItemsTable.category));
  res.json(GetCatalogCategoriesResponse.parse(categories));
});

router.get("/catalog/summary", async (_req, res): Promise<void> => {
  const [total] = await db.select({ total: count() }).from(catalogItemsTable);
  const categories = await db
    .selectDistinct({ name: catalogItemsTable.category })
    .from(catalogItemsTable);
  const recentItems = await db
    .select()
    .from(catalogItemsTable)
    .orderBy(desc(catalogItemsTable.createdAt), desc(catalogItemsTable.id))
    .limit(6);
  res.json(
    GetCatalogSummaryResponse.parse({
      totalItems: total.total,
      categoryCount: categories.length,
      recentItems,
    }),
  );
});

export default router;
