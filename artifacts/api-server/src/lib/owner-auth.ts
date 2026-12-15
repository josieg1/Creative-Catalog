import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler } from "express";

export const ownerSessionCookie = "creative_catalog_owner";
export const ownerSessionMaxAgeMs = 8 * 60 * 60 * 1000;

type OwnerSessionPayload = {
  sub: "owner";
  exp: number;
  nonce: string;
};

function sessionSecret(): string | null {
  return process.env.SESSION_SECRET?.trim() || null;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function constantTimeEqual(left: string, right: string): boolean {
  return timingSafeEqual(digest(left), digest(right));
}

export function ownerAuthConfigured(): boolean {
  return Boolean(
    sessionSecret() &&
      process.env.CATALOG_OWNER_EMAIL?.trim() &&
      process.env.CATALOG_OWNER_PASSWORD,
  );
}

export function verifyOwnerCredentials(email: unknown, password: unknown): boolean {
  const expectedEmail = process.env.CATALOG_OWNER_EMAIL?.trim().toLowerCase();
  const expectedPassword = process.env.CATALOG_OWNER_PASSWORD;
  if (!sessionSecret() || !expectedEmail || !expectedPassword) return false;
  if (typeof email !== "string" || typeof password !== "string") return false;

  return (
    constantTimeEqual(email.trim().toLowerCase(), expectedEmail) &&
    constantTimeEqual(password, expectedPassword)
  );
}

export function createOwnerSession(now = Date.now()): string {
  const secret = sessionSecret();
  if (!secret) throw new Error("Owner session signing is not configured.");

  const payload: OwnerSessionPayload = {
    sub: "owner",
    exp: now + ownerSessionMaxAgeMs,
    nonce: randomBytes(18).toString("base64url"),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function isOwnerSession(cookieValue: unknown, now = Date.now()): boolean {
  const secret = sessionSecret();
  if (!secret || typeof cookieValue !== "string") return false;
  const [encodedPayload, encodedSignature, extra] = cookieValue.split(".");
  if (!encodedPayload || !encodedSignature || extra !== undefined) return false;

  const expectedSignature = createHmac("sha256", secret).update(encodedPayload).digest();
  let suppliedSignature: Buffer;
  try {
    suppliedSignature = Buffer.from(encodedSignature, "base64url");
  } catch {
    return false;
  }
  if (
    suppliedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(suppliedSignature, expectedSignature)
  ) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as Partial<OwnerSessionPayload>;
    return (
      payload.sub === "owner" &&
      typeof payload.exp === "number" &&
      Number.isFinite(payload.exp) &&
      payload.exp > now &&
      typeof payload.nonce === "string" &&
      payload.nonce.length >= 16
    );
  } catch {
    return false;
  }
}

export function ownerCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api",
    maxAge: ownerSessionMaxAgeMs,
  };
}

export function isSameOriginRequest(req: Request): boolean {
  const origin = req.get("origin");
  const host =
    req.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.get("host");
  const protocol =
    req.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    req.protocol;
  if (!origin || !host || !protocol) return false;

  try {
    return new URL(origin).origin === new URL(`${protocol}://${host}`).origin;
  } catch {
    return false;
  }
}

export const requireSameOrigin: RequestHandler = (req, res, next) => {
  if (!isSameOriginRequest(req)) {
    res.status(403).json({ error: "Requests from this origin are not allowed." });
    return;
  }
  next();
};

export const requireOwner: RequestHandler = (req, res, next) => {
  if (!isOwnerSession(req.cookies?.[ownerSessionCookie])) {
    res.status(401).json({ error: "Owner sign-in is required." });
    return;
  }
  next();
};
