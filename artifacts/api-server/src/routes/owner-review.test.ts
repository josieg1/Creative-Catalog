import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";
import type { Server } from "node:http";

const canRunDatabaseTests = Boolean(process.env.DATABASE_URL);

describe("owner-reviewed catalog contributions", { skip: !canRunDatabaseTests }, () => {
  let server: Server | undefined;
  let baseUrl = "";
  let db!: typeof import("@workspace/db").db;
  let pool!: typeof import("@workspace/db").pool;
  let catalogItemsTable!: typeof import("@workspace/db").catalogItemsTable;
  let catalogSubmissionsTable!: typeof import("@workspace/db").catalogSubmissionsTable;
  let itemIds: number[] = [];
  let submissionIds: number[] = [];
  let ownerCookie = "";

  const ownerEmail = "owner-review-test@example.test";
  const ownerPassword = "test-owner-password-not-for-production";
  const marker = `owner-review-${process.pid}-${randomUUID().replaceAll("-", "").slice(0, 12)}`;
  const submissionUrl = `https://owner-review.example.test/${marker}`;

  before(async () => {
    process.env.SESSION_SECRET = "owner-review-test-session-secret-keep-out-of-production";
    process.env.CATALOG_OWNER_EMAIL = ownerEmail;
    process.env.CATALOG_OWNER_PASSWORD = ownerPassword;

    const database = await import("@workspace/db");
    db = database.db;
    pool = database.pool;
    catalogItemsTable = database.catalogItemsTable;
    catalogSubmissionsTable = database.catalogSubmissionsTable;
    const { default: app } = await import("../app");

    server = app.listen(0);
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not bind to a TCP port.");
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (itemIds.length) {
      const { inArray } = await import("drizzle-orm");
      await db.delete(catalogItemsTable).where(inArray(catalogItemsTable.id, itemIds));
    }
    if (submissionIds.length) {
      const { inArray } = await import("drizzle-orm");
      await db.delete(catalogSubmissionsTable).where(inArray(catalogSubmissionsTable.id, submissionIds));
    }
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => error ? reject(error) : resolve());
      });
    }
    if (pool) await pool.end();
  });

  async function request(path: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    if (options.method && options.method !== "GET") headers.set("Origin", baseUrl);
    if (ownerCookie) headers.set("Cookie", ownerCookie);
    return fetch(`${baseUrl}/api${path}`, { ...options, headers });
  }

  function submissionBody(title = `${marker}-pending`) {
    return {
      title,
      sourceUrl: submissionUrl,
      category: "Compilations",
      contributor: "Catalog test contributor",
      description: `Private pending record ${marker}`,
      tags: [`topic:${marker}`],
      topics: ["visual reference"],
      mediums: ["Digital"],
      formats: ["Directory"],
    };
  }

  test("rejects public writes, keeps guest submissions private, and only publishes on owner approval", async () => {
    const beforeSummary = await (await request("/catalog/summary")).json() as { totalItems: number };
    const beforeCategories = await (await request("/catalog/categories")).json() as Array<{ name: string; count: number }>;
    const compilationsCount = beforeCategories.find(({ name }) => name === "Compilations")?.count;

    assert.deepEqual(await (await request("/admin/session")).json(), { authenticated: false });

    const unauthenticatedCreate = await request("/catalog/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: marker, sourceUrl: submissionUrl, category: "Compilations" }),
    });
    assert.equal(unauthenticatedCreate.status, 401);

    assert.equal((await request("/catalog/items/1", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "unauthorized edit" }),
    })).status, 401);
    assert.equal((await request("/catalog/items/1", { method: "DELETE" })).status, 401);
    assert.equal((await request("/admin/submissions")).status, 401);
    assert.equal((await request("/admin/submissions/999/approve", { method: "POST" })).status, 401);
    assert.equal((await request("/admin/submissions/999/decline", { method: "POST" })).status, 401);

    const whitespaceContributor = await request("/catalog/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...submissionBody(), contributor: "   " }),
    });
    assert.equal(whitespaceContributor.status, 400);

    const pendingResponse = await request("/catalog/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submissionBody()),
    });
    assert.equal(pendingResponse.status, 201);
    const pendingReceipt = await pendingResponse.json() as { id: number; status: string };
    assert.equal(pendingReceipt.status, "pending");
    submissionIds.push(pendingReceipt.id);
    assert.equal((await request(`/catalog/submissions/${pendingReceipt.id}`)).status, 404);

    const publicSearch = await request(`/catalog/items?search=${encodeURIComponent(marker)}`);
    assert.equal(publicSearch.status, 200);
    assert.deepEqual(await publicSearch.json(), []);
    assert.equal((await (await request("/catalog/summary")).json() as { totalItems: number }).totalItems, beforeSummary.totalItems);
    const afterCategories = await (await request("/catalog/categories")).json() as Array<{ name: string; count: number }>;
    assert.equal(afterCategories.find(({ name }) => name === "Compilations")?.count, compilationsCount);
    const publicTags = await (await request("/catalog/tags")).json() as Array<{ tag: string }>;
    assert.equal(publicTags.some(({ tag }) => tag === `topic:${marker}`), false);

    const invalidLogin = await request("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: "not-the-owner-password" }),
    });
    assert.equal(invalidLogin.status, 401);

    const loginResponse = await request("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail.toUpperCase(), password: ownerPassword }),
    });
    assert.equal(loginResponse.status, 200);
    assert.deepEqual(await loginResponse.json(), { authenticated: true });
    const setCookie = loginResponse.headers.get("set-cookie");
    assert.ok(setCookie);
    ownerCookie = setCookie.split(";")[0];
    assert.deepEqual(await (await request("/admin/session")).json(), { authenticated: true });

    const crossOriginWrite = await fetch(`${baseUrl}/api/catalog/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://untrusted.example.test",
        Cookie: ownerCookie,
      },
      body: JSON.stringify({
        title: `${marker}-cross-origin`,
        sourceUrl: `https://owner-review.example.test/${marker}-cross-origin`,
        category: "Compilations",
      }),
    });
    assert.equal(crossOriginWrite.status, 403);

    const inbox = await (await request("/admin/submissions")).json() as Array<{ id: number; title: string; contributor: string }>;
    assert.equal(inbox.some(({ id, title, contributor }) => {
      if (title === `${marker}-pending`) {
        assert.equal(contributor, "Catalog test contributor");
        submissionIds.push(id);
        return true;
      }
      return false;
    }), true);

    const approveId = pendingReceipt.id;
    const approval = await request(`/admin/submissions/${approveId}/approve`, { method: "POST" });
    assert.equal(approval.status, 201);
    const publishedItem = await approval.json() as { id: number; title: string; contributor: string };
    itemIds.push(publishedItem.id);
    assert.equal(publishedItem.title, `${marker}-pending`);
    assert.equal(publishedItem.contributor, "Catalog test contributor");
    const publicDetail = await (await request(`/catalog/items/${publishedItem.id}`)).json() as { title: string };
    assert.equal(publicDetail.title, `${marker}-pending`);
    assert.equal((await (await request(`/catalog/items?search=${encodeURIComponent(marker)}`)).json() as unknown[]).length, 1);

    const secondSubmissionResponse = await request("/catalog/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submissionBody(`${marker}-declined`)),
    });
    assert.equal(secondSubmissionResponse.status, 201);
    const secondSubmission = await secondSubmissionResponse.json() as { id: number };
    submissionIds.push(secondSubmission.id);
    const declineResponse = await request(`/admin/submissions/${secondSubmission.id}/decline`, { method: "POST" });
    assert.equal(declineResponse.status, 200);
    assert.deepEqual(await declineResponse.json(), { id: secondSubmission.id, status: "declined" });
    assert.deepEqual(await (await request(`/catalog/items?search=${encodeURIComponent(`${marker}-declined`)}`)).json(), []);
    assert.equal((await request(`/admin/submissions/${secondSubmission.id}/approve`, { method: "POST" })).status, 409);

    const ownerCreate = await request("/catalog/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${marker}-owner-created`,
        sourceUrl: `https://owner-review.example.test/${marker}-owner`,
        category: "Compilations",
        contributor: "Catalog owner",
      }),
    });
    assert.equal(ownerCreate.status, 201);
    const directItem = await ownerCreate.json() as { id: number };
    itemIds.push(directItem.id);

    const updateResponse = await request(`/catalog/items/${directItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "Updated by the owner." }),
    });
    assert.equal(updateResponse.status, 200);
    assert.equal((await updateResponse.json() as { description: string }).description, "Updated by the owner.");
    assert.equal((await request(`/catalog/items/${directItem.id}`, { method: "DELETE" })).status, 204);
    itemIds = itemIds.filter((id) => id !== directItem.id);

    const logout = await request("/admin/logout", { method: "POST" });
    assert.equal(logout.status, 200);
    ownerCookie = "";
    assert.deepEqual(await (await request("/admin/session")).json(), { authenticated: false });
  });
});
