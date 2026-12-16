import { and, arrayContains, arrayOverlaps, asc, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  CreateCatalogItemBody,
  CreateCatalogItemResponse,
  CreateCatalogCategoryBody,
  CreateCatalogCategoryResponse,
  CreateCatalogSubmissionBody,
  CreateCatalogSubmissionResponse,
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
import { catalogItemsTable, catalogShelvesTable, catalogSubmissionsTable, db } from "@workspace/db";
import { mergeCatalogFacets, tagsFromCatalogFacets } from "../lib/catalog-facets";
import { CatalogInspectError, inspectCatalogLink } from "../lib/catalog-inspector";
import { requireOwner, requireSameOrigin } from "../lib/owner-auth";
import {
  findCatalogShelfByLegacyName,
  getCatalogGroupCategoryNames,
  getCatalogShelfCategoryNames,
  getCatalogShelfIdForName,
  getCatalogShelfGroup,
  groupCatalogCategories,
  normalizeCatalogShelfName,
  normalizeCatalogShelfNameKey,
  catalogShelfDefinitions,
} from "../lib/catalog-shelves";

const router: IRouter = Router();

/** Items whose main shelf or one of their extra shelves is in `names`. */
function onShelves(names: string[]) {
  return or(inArray(catalogItemsTable.category, names), arrayOverlaps(catalogItemsTable.extraCategories, names))!;
}

/** Every shelf name in use, as a main shelf or an extra one. */
async function storedShelfNames(): Promise<string[]> {
  const rows = await db.execute<{ name: string }>(sql`
    select distinct name from (
      select ${catalogItemsTable.category} as name from ${catalogItemsTable}
      union
      select unnest(${catalogItemsTable.extraCategories}) as name from ${catalogItemsTable}
    ) shelves`);
  return rows.rows.map(({ name }) => name);
}

/** Extra shelves: trimmed, unique, and never the main shelf itself. */
function cleanExtraShelves(extra: string[] | undefined, mainShelf: string): string[] {
  const seen = new Set([mainShelf.trim().toLowerCase()]);
  const output: string[] = [];
  for (const raw of extra ?? []) {
    const name = raw.trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    output.push(name);
  }
  return output;
}
const inspectionRateWindowMs = 60_000;
const inspectionRateLimit = 8;
const inspectionRateBuckets = new Map<string, { count: number; resetAt: number }>();
const submissionRateWindowMs = 60 * 60 * 1000;
const submissionRateLimit = 12;
const submissionRateBuckets = new Map<string, { count: number; resetAt: number }>();

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: unknown; cause?: unknown };
  if (candidate.code === "23505") return true;
  return Boolean(
    candidate.cause &&
    typeof candidate.cause === "object" &&
    (candidate.cause as { code?: unknown }).code === "23505",
  );
}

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

function allowCatalogSubmission(clientIp: string): boolean {
  const now = Date.now();
  for (const [key, bucket] of submissionRateBuckets) {
    if (bucket.resetAt <= now) submissionRateBuckets.delete(key);
  }

  const bucket = submissionRateBuckets.get(clientIp);
  if (!bucket || bucket.resetAt <= now) {
    submissionRateBuckets.set(clientIp, { count: 1, resetAt: now + submissionRateWindowMs });
    return true;
  }
  if (bucket.count >= submissionRateLimit) return false;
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

router.post("/catalog/items/:id/inspect", async (req, res): Promise<void> => {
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

  if (!allowLinkInspection(req.ip || req.socket.remoteAddress || "unknown")) {
    res.status(429).json({ error: "Please wait a moment before inspecting another link." });
    return;
  }

  try {
    const categories = await db
      .selectDistinct({ name: catalogItemsTable.category })
      .from(catalogItemsTable);
    const preview = await inspectCatalogLink(item.sourceUrl, categories.map(({ name }) => name));
    res.json(InspectCatalogLinkResponse.parse(preview));
  } catch (error) {
    if (error instanceof CatalogInspectError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    req.log.error(
      { errorName: error instanceof Error ? error.name : "UnknownError" },
      "Catalog metadata refresh failed",
    );
    res.status(502).json({ error: "The page metadata could not be refreshed right now." });
  }
});

router.get("/catalog/items", async (req, res): Promise<void> => {
  const query = {
    ...req.query,
    tags: typeof req.query.tags === "string" ? [req.query.tags] : req.query.tags,
    anyTags: typeof req.query.anyTags === "string" ? [req.query.anyTags] : req.query.anyTags,
  };
  const parsed = GetCatalogItemsQueryParams.safeParse(query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const conditions = [];
  if (parsed.data.shelfId) {
    let shelfCategoryNames = getCatalogShelfCategoryNames(parsed.data.shelfId, []);
    if (!shelfCategoryNames) {
      const [registeredShelf] = await db
        .select({ name: catalogShelvesTable.name })
        .from(catalogShelvesTable)
        .where(eq(catalogShelvesTable.id, parsed.data.shelfId))
        .limit(1);
      if (registeredShelf) shelfCategoryNames = [registeredShelf.name];
    }
    if (!shelfCategoryNames) {
      shelfCategoryNames = getCatalogShelfCategoryNames(parsed.data.shelfId, await storedShelfNames());
    }
    if (!shelfCategoryNames) {
      res.status(400).json({ error: "The selected shelf is not available." });
      return;
    }
    conditions.push(onShelves(shelfCategoryNames));
  } else if (parsed.data.groupId) {
    const groupCategoryNames = getCatalogGroupCategoryNames(parsed.data.groupId, await storedShelfNames());
    if (!groupCategoryNames) {
      res.status(400).json({ error: "The selected group is not available." });
      return;
    }
    if (!groupCategoryNames.length) {
      res.json(GetCatalogItemsResponse.parse([]));
      return;
    }
    conditions.push(onShelves(groupCategoryNames));
  } else if (parsed.data.category) {
    const shelf = findCatalogShelfByLegacyName(parsed.data.category);
    conditions.push(onShelves(shelf ? [shelf.name, ...shelf.legacyNames] : [parsed.data.category]));
  }
  if (parsed.data.tags?.length) {
    conditions.push(arrayContains(catalogItemsTable.tags, parsed.data.tags));
  }
  if (parsed.data.anyTags?.length) {
    conditions.push(arrayOverlaps(catalogItemsTable.tags, parsed.data.anyTags));
  }
  if (parsed.data.search?.trim()) {
    const pattern = `%${parsed.data.search.trim()}%`;
    conditions.push(
      or(
        ilike(catalogItemsTable.title, pattern),
        ilike(catalogItemsTable.category, pattern),
        sql`array_to_string(${catalogItemsTable.extraCategories}, ' ') ilike ${pattern}`,
        ilike(catalogItemsTable.description, pattern),
        ilike(catalogItemsTable.contributor, pattern),
        sql`array_to_string(${catalogItemsTable.tags}, ' ') ilike ${pattern}`,
        sql`concat_ws(' ', ${catalogItemsTable.sourceType}, ${catalogItemsTable.collectionType}, array_to_string(${catalogItemsTable.topics}, ' '), array_to_string(${catalogItemsTable.mediums}, ' '), array_to_string(${catalogItemsTable.formats}, ' '), array_to_string(${catalogItemsTable.periods}, ' '), array_to_string(${catalogItemsTable.places}, ' '), array_to_string(${catalogItemsTable.creators}, ' ')) ilike ${pattern}`,
      ),
    );
  }

  const items = await db
    .select()
    .from(catalogItemsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(catalogItemsTable.createdAt), asc(catalogItemsTable.title), asc(catalogItemsTable.id))
    .limit(parsed.data.limit ?? 500)
    .offset(parsed.data.offset ?? 0);

  res.json(GetCatalogItemsResponse.parse(items));
});

router.post("/catalog/submissions", requireSameOrigin, async (req, res): Promise<void> => {
  if (!allowCatalogSubmission(req.ip || req.socket.remoteAddress || "unknown")) {
    res.status(429).json({ error: "Please wait before sending another catalog suggestion." });
    return;
  }

  const parsed = CreateCatalogSubmissionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const contributor = parsed.data.contributor.trim();
  if (!contributor) {
    res.status(400).json({ error: "Enter your name so the owner can review your suggestion." });
    return;
  }
  if (parsed.data.dateStart != null && parsed.data.dateEnd != null && parsed.data.dateStart > parsed.data.dateEnd) {
    res.status(400).json({ error: "The start year must be earlier than or equal to the end year." });
    return;
  }

  const signals = {
    sourceUrl: parsed.data.sourceUrl,
    title: parsed.data.title,
    description: parsed.data.description,
  };
  const facets = mergeCatalogFacets(
    {
      topics: parsed.data.topics,
      mediums: parsed.data.mediums,
      formats: parsed.data.formats,
      periods: parsed.data.periods,
      dateStart: parsed.data.dateStart,
      dateEnd: parsed.data.dateEnd,
      places: parsed.data.places,
      creators: parsed.data.creators,
      sourceType: parsed.data.sourceType,
      collectionType: parsed.data.collectionType,
    },
    signals,
    parsed.data.category,
    parsed.data.tags ?? [],
  );
  const tags = parsed.data.tags === undefined
    ? tagsFromCatalogFacets(facets, parsed.data.category, parsed.data.sourceUrl)
    : parsed.data.tags;
  const [submission] = await db
    .insert(catalogSubmissionsTable)
    .values({
      title: parsed.data.title,
      sourceUrl: parsed.data.sourceUrl,
      category: parsed.data.category,
      extraCategories: cleanExtraShelves(parsed.data.extraCategories, parsed.data.category),
      imageUrl: parsed.data.imageUrl ?? null,
      description: parsed.data.description ?? null,
      contributor,
      tags,
      ...facets,
    })
    .returning({
      id: catalogSubmissionsTable.id,
      status: catalogSubmissionsTable.status,
      createdAt: catalogSubmissionsTable.createdAt,
    });

  res.status(201).json(CreateCatalogSubmissionResponse.parse(submission));
});

router.post("/catalog/items", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
  const parsed = CreateCatalogItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.dateStart != null && parsed.data.dateEnd != null && parsed.data.dateStart > parsed.data.dateEnd) {
    res.status(400).json({ error: "The start year must be earlier than or equal to the end year." });
    return;
  }

  const signals = {
    sourceUrl: parsed.data.sourceUrl,
    title: parsed.data.title,
    description: parsed.data.description,
  };
  const facets = mergeCatalogFacets(
    {
      topics: parsed.data.topics,
      mediums: parsed.data.mediums,
      formats: parsed.data.formats,
      periods: parsed.data.periods,
      dateStart: parsed.data.dateStart,
      dateEnd: parsed.data.dateEnd,
      places: parsed.data.places,
      creators: parsed.data.creators,
      sourceType: parsed.data.sourceType,
      collectionType: parsed.data.collectionType,
    },
    signals,
    parsed.data.category,
    parsed.data.tags ?? [],
  );
  const tags = parsed.data.tags === undefined
    ? tagsFromCatalogFacets(facets, parsed.data.category, parsed.data.sourceUrl)
    : parsed.data.tags;

  const [item] = await db
    .insert(catalogItemsTable)
    .values({
      title: parsed.data.title,
      sourceUrl: parsed.data.sourceUrl,
      category: parsed.data.category,
      extraCategories: cleanExtraShelves(parsed.data.extraCategories, parsed.data.category),
      imageUrl: parsed.data.imageUrl ?? null,
      description: parsed.data.description ?? null,
      contributor: parsed.data.contributor ?? null,
      tags,
      ...facets,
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

router.patch("/catalog/items/:id", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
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

  const nextDateStart = parsed.data.dateStart === undefined ? currentItem.dateStart : parsed.data.dateStart;
  const nextDateEnd = parsed.data.dateEnd === undefined ? currentItem.dateEnd : parsed.data.dateEnd;
  if (nextDateStart != null && nextDateEnd != null && nextDateStart > nextDateEnd) {
    res.status(400).json({ error: "The start year must be earlier than or equal to the end year." });
    return;
  }

  const update = { ...parsed.data };
  if (parsed.data.extraCategories !== undefined || parsed.data.category !== undefined) {
    update.extraCategories = cleanExtraShelves(
      parsed.data.extraCategories ?? currentItem.extraCategories,
      parsed.data.category ?? currentItem.category,
    );
  }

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

router.delete("/catalog/items/:id", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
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

router.post("/catalog/categories", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
  const parsed = CreateCatalogCategoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a shelf name and choose a valid pixel icon." });
    return;
  }
  const name = normalizeCatalogShelfName(parsed.data.name);
  const normalizedName = normalizeCatalogShelfNameKey(name);
  if (
    !name ||
    name.length > 80 ||
    /[\u0000-\u001f\u007f-\u009f]/u.test(name) ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parsed.data.iconId)
  ) {
    res.status(400).json({ error: "Enter a valid shelf name and pixel icon." });
    return;
  }
  if (catalogShelfDefinitions.some((shelf) => (
    normalizeCatalogShelfNameKey(shelf.name) === normalizedName ||
    shelf.legacyNames.some((legacyName) => normalizeCatalogShelfNameKey(legacyName) === normalizedName)
  ))) {
    res.status(400).json({ error: "A shelf with that name already exists." });
    return;
  }
  const id = getCatalogShelfIdForName(name);
  try {
    const [shelf] = await db.insert(catalogShelvesTable).values({
      id,
      name,
      normalizedName,
      iconId: parsed.data.iconId,
    }).returning();
    res.status(201).json(CreateCatalogCategoryResponse.parse({
      id: shelf.id,
      name: shelf.name,
      count: 0,
      legacyNames: [],
      groupId: "other",
      groupName: "Other",
      groupCount: 0,
      iconId: shelf.iconId,
    }));
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(400).json({ error: "A shelf with that name already exists." });
      return;
    }
    throw error;
  }
});

router.get("/catalog/categories", async (_req, res): Promise<void> => {
  const customShelves = await db.select().from(catalogShelvesTable);
  const shelfDefinitions = [
    ...catalogShelfDefinitions,
    ...customShelves.map((shelf) => ({
      id: shelf.id,
      name: shelf.name,
      legacyNames: [],
      iconId: shelf.iconId,
    })),
  ];
  const items = await db
    .select({ id: catalogItemsTable.id, category: catalogItemsTable.category, extraCategories: catalogItemsTable.extraCategories })
    .from(catalogItemsTable);
  // Each item counts on its main shelf and on every extra shelf; group totals count
  // an item once even when it sits on several shelves of the same group.
  const shelfCounts = new Map<string, number>();
  const groupCounts = new Map<string, number>();
  for (const item of items) {
    const names = [...new Set([item.category, ...item.extraCategories])];
    for (const name of names) shelfCounts.set(name, (shelfCounts.get(name) ?? 0) + 1);
    for (const groupId of new Set(names.map((name) => getCatalogShelfGroup(name).id))) {
      groupCounts.set(groupId, (groupCounts.get(groupId) ?? 0) + 1);
    }
  }
  const rows = [...shelfCounts].map(([name, total]) => ({ name, count: total }));
  const usedNames = new Set(rows.map(({ name }) => normalizeCatalogShelfNameKey(name)));
  for (const shelf of customShelves) {
    if (!usedNames.has(normalizeCatalogShelfNameKey(shelf.name))) {
      rows.push({ name: shelf.name, count: 0 });
    }
  }
  const categories = groupCatalogCategories(rows, shelfDefinitions).map((category) => ({
    ...category,
    groupCount: groupCounts.get(category.groupId) ?? category.count,
  }));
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
  const categories = await storedShelfNames();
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
