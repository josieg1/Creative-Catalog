import assert from "node:assert/strict";
import { test } from "node:test";
import { createOwnerSession, isOwnerSession, ownerSessionMaxAgeMs } from "./owner-auth";

test("owner sessions expire and reject signature changes", () => {
  process.env.SESSION_SECRET = "owner-review-unit-session-secret-keep-out";
  process.env.CATALOG_OWNER_EMAIL = "unit-owner@example.test";
  process.env.CATALOG_OWNER_PASSWORD = "unit-test-password";
  const now = 1_900_000_000_000;
  const token = createOwnerSession(now);
  assert.equal(isOwnerSession(token, now), true);
  assert.equal(isOwnerSession(token, now + ownerSessionMaxAgeMs + 1), false);
  const [payload, signature] = token.split(".");
  const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
  assert.equal(isOwnerSession(`${payload}.${changedSignature}`, now), false);
  assert.equal(isOwnerSession("", now), false);
});
