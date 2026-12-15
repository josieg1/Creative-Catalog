import { asc, eq } from "drizzle-orm";
import { Router, type IRouter, type Request } from "express";
import {
  ApproveOwnerSubmissionBody,
  ApproveOwnerSubmissionParams,
  ApproveOwnerSubmissionResponse,
  DeclineOwnerSubmissionParams,
  DeclineOwnerSubmissionResponse,
  GetOwnerSubmissionsResponse,
  LoginOwnerBody,
  LoginOwnerResponse,
  LogoutOwnerResponse,
  GetOwnerSessionResponse,
} from "@workspace/api-zod";
import { catalogItemsTable, catalogSubmissionsTable, db } from "@workspace/db";
import {
  createOwnerSession,
  isOwnerSession,
  ownerAuthConfigured,
  ownerCookieOptions,
  ownerSessionCookie,
  requireOwner,
  requireSameOrigin,
  verifyOwnerCredentials,
} from "../lib/owner-auth";

const router: IRouter = Router();
const loginWindowMs = 15 * 60 * 1000;
const loginAttemptLimit = 5;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function allowLoginAttempt(key: string): boolean {
  const now = Date.now();
  for (const [bucketKey, bucket] of loginAttempts) {
    if (bucket.resetAt <= now) loginAttempts.delete(bucketKey);
  }

  const bucket = loginAttempts.get(key);
  if (!bucket || bucket.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + loginWindowMs });
    return true;
  }
  if (bucket.count >= loginAttemptLimit) return false;
  bucket.count += 1;
  return true;
}

type ApproveSubmissionEdits = ReturnType<typeof ApproveOwnerSubmissionBody.parse>;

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

function cleanStringList(values: string[] | undefined, fallback: string[]): string[] {
  if (values === undefined) return fallback;
  const seen = new Set<string>();
  const output: string[] = [];
  for (const raw of values) {
    const value = raw.trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    output.push(value);
  }
  return output;
}

function submissionCatalogValues(
  submission: typeof catalogSubmissionsTable.$inferSelect,
  edits: ApproveSubmissionEdits,
) {
  const category = edits.category !== undefined ? edits.category.trim() : submission.category;
  return {
    title: edits.title !== undefined ? edits.title.trim() : submission.title,
    sourceUrl: edits.sourceUrl !== undefined ? edits.sourceUrl.trim() : submission.sourceUrl,
    category,
    extraCategories: cleanExtraShelves(
      edits.extraCategories ?? submission.extraCategories,
      category,
    ),
    imageUrl: edits.imageUrl !== undefined ? (edits.imageUrl?.trim() || null) : submission.imageUrl,
    description: edits.description !== undefined ? (edits.description?.trim() || null) : submission.description,
    contributor: edits.contributor !== undefined ? (edits.contributor?.trim() || null) : submission.contributor,
    tags: edits.tags !== undefined ? [...new Set(edits.tags)] : submission.tags,
    topics: cleanStringList(edits.topics, submission.topics),
    mediums: cleanStringList(edits.mediums, submission.mediums),
    formats: cleanStringList(edits.formats, submission.formats),
    periods: cleanStringList(edits.periods, submission.periods),
    dateStart: edits.dateStart === undefined ? submission.dateStart : edits.dateStart,
    dateEnd: edits.dateEnd === undefined ? submission.dateEnd : edits.dateEnd,
    places: cleanStringList(edits.places, submission.places),
    creators: cleanStringList(edits.creators, submission.creators),
    sourceType: edits.sourceType !== undefined ? (edits.sourceType?.trim() || null) : submission.sourceType,
    collectionType: edits.collectionType !== undefined ? (edits.collectionType?.trim() || null) : submission.collectionType,
    createdAt: submission.createdAt,
  };
}

router.get("/admin/session", (req, res): void => {
  res.setHeader("Cache-Control", "no-store");
  res.json(GetOwnerSessionResponse.parse({
    authenticated: isOwnerSession(req.cookies?.[ownerSessionCookie]),
  }));
});

router.post("/admin/login", requireSameOrigin, (req, res): void => {
  if (!ownerAuthConfigured()) {
    res.status(503).json({ error: "Owner sign-in is not configured." });
    return;
  }
  if (!allowLoginAttempt(clientKey(req))) {
    res.status(429).json({ error: "Too many sign-in attempts. Please wait before trying again." });
    return;
  }

  const parsed = LoginOwnerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter the owner email and password." });
    return;
  }
  if (!verifyOwnerCredentials(parsed.data.email, parsed.data.password)) {
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }

  loginAttempts.delete(clientKey(req));
  res.cookie(ownerSessionCookie, createOwnerSession(), ownerCookieOptions());
  res.json(LoginOwnerResponse.parse({ authenticated: true }));
});

router.post("/admin/logout", requireSameOrigin, (req, res): void => {
  res.clearCookie(ownerSessionCookie, ownerCookieOptions());
  res.json(LogoutOwnerResponse.parse({ authenticated: false }));
});

router.get("/admin/submissions", requireOwner, async (_req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const submissions = await db
    .select()
    .from(catalogSubmissionsTable)
    .where(eq(catalogSubmissionsTable.status, "pending"))
    .orderBy(asc(catalogSubmissionsTable.createdAt), asc(catalogSubmissionsTable.id));
  res.json(GetOwnerSubmissionsResponse.parse(submissions));
});

router.post("/admin/submissions/:id/approve", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
  const params = ApproveOwnerSubmissionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Submission ID is invalid." });
    return;
  }

  const parsedBody = ApproveOwnerSubmissionBody.safeParse(req.body ?? {});
  if (!parsedBody.success) {
    res.status(400).json({ error: parsedBody.error.message });
    return;
  }
  const edits = parsedBody.data;
  if (edits.title !== undefined && !edits.title.trim()) {
    res.status(400).json({ error: "Title cannot be empty." });
    return;
  }
  if (edits.category !== undefined && !edits.category.trim()) {
    res.status(400).json({ error: "Category cannot be empty." });
    return;
  }
  if (edits.sourceUrl !== undefined && !/^https?:\/\//i.test(edits.sourceUrl.trim())) {
    res.status(400).json({ error: "Archive link must start with http:// or https://." });
    return;
  }
  if (edits.imageUrl != null && !/^https?:\/\//i.test(edits.imageUrl.trim())) {
    res.status(400).json({ error: "Thumbnail URL must start with http:// or https://." });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const [submission] = await tx
      .select()
      .from(catalogSubmissionsTable)
      .where(eq(catalogSubmissionsTable.id, params.data.id))
      .limit(1)
      .for("update");
    if (!submission) return { kind: "missing" as const };
    if (submission.status !== "pending") return { kind: "not-pending" as const };

    const nextDateStart = edits.dateStart === undefined ? submission.dateStart : edits.dateStart;
    const nextDateEnd = edits.dateEnd === undefined ? submission.dateEnd : edits.dateEnd;
    if (nextDateStart != null && nextDateEnd != null && nextDateStart > nextDateEnd) {
      return {
        kind: "invalid" as const,
        error: "The start year must be earlier than or equal to the end year.",
      };
    }

    const [item] = await tx
      .insert(catalogItemsTable)
      .values(submissionCatalogValues(submission, edits))
      .returning();
    await tx
      .update(catalogSubmissionsTable)
      .set({
        status: "approved",
        reviewedAt: new Date(),
        approvedCatalogItemId: item.id,
      })
      .where(eq(catalogSubmissionsTable.id, submission.id));
    return { kind: "approved" as const, item };
  });

  if (result.kind === "missing") {
    res.status(404).json({ error: "Submission not found." });
    return;
  }
  if (result.kind === "not-pending") {
    res.status(409).json({ error: "This submission is no longer waiting for review." });
    return;
  }
  if (result.kind === "invalid") {
    res.status(400).json({ error: result.error });
    return;
  }
  res.status(201).json(ApproveOwnerSubmissionResponse.parse(result.item));
});

router.post("/admin/submissions/:id/decline", requireOwner, requireSameOrigin, async (req, res): Promise<void> => {
  const params = DeclineOwnerSubmissionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Submission ID is invalid." });
    return;
  }

  const result = await db.transaction(async (tx) => {
    const [submission] = await tx
      .select({ id: catalogSubmissionsTable.id, status: catalogSubmissionsTable.status })
      .from(catalogSubmissionsTable)
      .where(eq(catalogSubmissionsTable.id, params.data.id))
      .limit(1)
      .for("update");
    if (!submission) return { kind: "missing" as const };
    if (submission.status !== "pending") return { kind: "not-pending" as const };

    await tx
      .update(catalogSubmissionsTable)
      .set({ status: "declined", reviewedAt: new Date() })
      .where(eq(catalogSubmissionsTable.id, submission.id));
    return { kind: "declined" as const, id: submission.id };
  });

  if (result.kind === "missing") {
    res.status(404).json({ error: "Submission not found." });
    return;
  }
  if (result.kind === "not-pending") {
    res.status(409).json({ error: "This submission is no longer waiting for review." });
    return;
  }
  res.json(DeclineOwnerSubmissionResponse.parse({ id: result.id, status: "declined" }));
});

export default router;
