import { and, arrayContains, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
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
  GetCatalogTagsResponse,
  GetCatalogSummaryResponse,
  InspectCatalogLinkBody,
  InspectCatalogLinkResponse,
  UpdateCatalogItemBody,
  UpdateCatalogItemParams,
  UpdateCatalogItemResponse,
} from "@workspace/api-zod";
import { catalogItemsTable, db } from "@workspace/db";
import { defaultCatalogTags } from "../lib/catalog-tags";
import { CatalogInspectError, inspectCatalogLink } from "../lib/catalog-inspector";

const router: IRouter = Router();
const inspectionRateWindowMs = 60_000;
const inspectionRateLimit = 8;
const inspectionRateBuckets = new Map<string, { count: number; resetAt: number }>();

function allowLinkInspection(clientIp: string): boolean {
  const now = Date.now();
  for (const [key, bucket] of inspectionRateBuckets) {
    if (bucket.resetAt <= now) inspectionRateBuckets.delete(key);
  }

  const bucket = inspectionRateBuckets.get(clientIp);
  if (!bucket || bucket.resetAt <= now) {
    inspectionRateBuckets.set(clientIp, { count: 1, resetAt: now + inspectionRateWindowMs });
    return true;
  }
  if (bucket.count >= inspectionRateLimit) return false;
  bucket.count += 1;
  return true;
}

router.post("/catalog/inspect", async (req, res): Promise<void> => {
  const parsed = InspectCatalogLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Paste a valid public website link." });
    return;
  }

  if (!allowLinkInspection(req.ip || req.socket.remoteAddress || "unknown")) {
    res.status(429).json({ error: "Please wait a moment before inspecting another link." });
    return;
  }

  try {
    const categories = await db
      .selectDistinct({ name: catalogItemsTable.category })
      .from(catalogItemsTable);
    const preview = await inspectCatalogLink(parsed.data.url, categories.map(({ name }) => name));
    res.json(InspectCatalogLinkResponse.parse(preview));
  } catch (error) {
    if (error instanceof CatalogInspectError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    req.log.error(
      { errorName: error instanceof Error ? error.name : "UnknownError" },
      "Catalog link inspection failed",
    );
    res.status(502).json({ error: "The link could not be inspected right now. You can still add it manually." });
  }
});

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
  if (parsed.data.tags?.length) {
    conditions.push(arrayContains(catalogItemsTable.tags, parsed.data.tags));
  }
  if (parsed.data.search?.trim()) {
    const pattern = `%${parsed.data.search.trim()}%`;
    conditions.push(
      or(
        ilike(catalogItemsTable.title, pattern),
        ilike(catalogItemsTable.category, pattern),
        ilike(catalogItemsTable.description, pattern),
        ilike(catalogItemsTable.contributor, pattern),
        sql`array_to_string(${catalogItemsTable.tags}, ' ') ilike ${pattern}`,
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
      tags: parsed.data.tags?.length ? parsed.data.tags : defaultCatalogTags(parsed.data.category, parsed.data.sourceUrl),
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

  const [currentItem] = await db
    .select()
    .from(catalogItemsTable)
    .where(eq(catalogItemsTable.id, params.data.id));
  if (!currentItem) {
    res.status(404).json({ error: "Catalog item not found" });
    return;
  }

  const update = {
    ...parsed.data,
    ...(parsed.data.tags
      ? {
          tags: parsed.data.tags.length
            ? parsed.data.tags
            : defaultCatalogTags(parsed.data.category ?? currentItem.category, parsed.data.sourceUrl ?? currentItem.sourceUrl),
        }
      : {}),
  };

  const [item] = await db
    .update(catalogItemsTable)
    .set(update)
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

router.get("/catalog/tags", async (_req, res): Promise<void> => {
  const rows = await db.select({ tags: catalogItemsTable.tags }).from(catalogItemsTable);
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const tag of new Set(row.tags)) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const tags = [...counts.entries()]
    .map(([tag, tagCount]) => ({ tag, count: tagCount }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
  res.json(GetCatalogTagsResponse.parse(tags));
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
