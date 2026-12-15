import { asc, eq } from "drizzle-orm";
import { Router, type IRouter, type Request } from "express";
import {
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

function submissionCatalogValues(submission: typeof catalogSubmissionsTable.$inferSelect) {
  return {
    title: submission.title,
    sourceUrl: submission.sourceUrl,
    category: submission.category,
    extraCategories: submission.extraCategories,
    imageUrl: submission.imageUrl,
    description: submission.description,
    contributor: submission.contributor,
    tags: submission.tags,
    topics: submission.topics,
    mediums: submission.mediums,
    formats: submission.formats,
    periods: submission.periods,
    dateStart: submission.dateStart,
    dateEnd: submission.dateEnd,
    places: submission.places,
    creators: submission.creators,
    sourceType: submission.sourceType,
    collectionType: submission.collectionType,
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

  const result = await db.transaction(async (tx) => {
    const [submission] = await tx
      .select()
      .from(catalogSubmissionsTable)
      .where(eq(catalogSubmissionsTable.id, params.data.id))
      .limit(1)
      .for("update");
    if (!submission) return { kind: "missing" as const };
    if (submission.status !== "pending") return { kind: "not-pending" as const };

    const [item] = await tx
      .insert(catalogItemsTable)
      .values(submissionCatalogValues(submission))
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
