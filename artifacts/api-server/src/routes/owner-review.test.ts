import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, describe, test } from "node:test";
import type { Server } from "node:http";
import { eq } from "drizzle-orm";
import {
  createOwnerSession,
  ownerSessionCookie,
  ownerSessionMaxAgeMs,
} from "../lib/owner-auth";

const canRunDatabaseTests = Boolean(process.env.DATABASE_URL);

describe("owner-reviewed catalog contributions", { skip: !canRunDatabaseTests }, () => {
  let server: Server | undefined;
  let baseUrl = "";
  let db!: typeof import("@workspace/db").db;
  let pool!: typeof import("@workspace/db").pool;
  let catalogItemsTable!: typeof import("@workspace/db").catalogItemsTable;
  let catalogShelvesTable!: typeof import("@workspace/db").catalogShelvesTable;
  let catalogSubmissionsTable!: typeof import("@workspace/db").catalogSubmissionsTable;
  let itemIds: number[] = [];
  let shelfIds: string[] = [];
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
    catalogShelvesTable = database.catalogShelvesTable;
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
    if (shelfIds.length) {
      const { inArray } = await import("drizzle-orm");
      await db.delete(catalogShelvesTable).where(inArray(catalogShelvesTable.id, shelfIds));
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
    assert.equal((await request("/catalog/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${marker} shelf`, iconId: "interface-essential-find-text" }),
    })).status, 401);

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
    const crossOriginShelfWrite = await fetch(`${baseUrl}/api/catalog/categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://untrusted.example.test",
        Cookie: ownerCookie,
      },
      body: JSON.stringify({ name: `${marker} shelf`, iconId: "interface-essential-find-text" }),
    });
    assert.equal(crossOriginShelfWrite.status, 403);

    const invalidShelf = await request("/catalog/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "   ", iconId: "invalid icon id" }),
    });
    assert.equal(invalidShelf.status, 400);

    const createShelf = await request("/catalog/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `  ${marker}   Shelf `, iconId: "interface-essential-find-text" }),
    });
    assert.equal(createShelf.status, 201);
    const createdShelf = await createShelf.json() as { id: string; name: string; count: number; groupId: string; iconId: string };
    shelfIds.push(createdShelf.id);
    assert.equal(createdShelf.name, `${marker} Shelf`);
    assert.equal(createdShelf.count, 0);
    assert.equal(createdShelf.groupId, "other");
    assert.equal(createdShelf.iconId, "interface-essential-find-text");

    const duplicateShelf = await request("/catalog/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${marker.toUpperCase()} shelf`, iconId: "interface-essential-find-text" }),
    });
    assert.equal(duplicateShelf.status, 400);
    const categoriesWithShelf = await (await request("/catalog/categories")).json() as Array<{ id: string; name: string; iconId: string | null }>;
    assert.equal(categoriesWithShelf.filter((category) => category.id === createdShelf.id).length, 1);
    assert.equal(categoriesWithShelf.find((category) => category.id === createdShelf.id)?.iconId, "interface-essential-find-text");
    const emptyShelfBrowse = await request(`/catalog/items?shelfId=${encodeURIComponent(createdShelf.id)}`);
    assert.equal(emptyShelfBrowse.status, 200);
    assert.deepEqual(await emptyShelfBrowse.json(), []);

    const itemOnNewShelf = await request("/catalog/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${marker}-custom-shelf`,
        sourceUrl: `https://owner-review.example.test/${marker}-custom-shelf`,
        category: createdShelf.name,
      }),
    });
    assert.equal(itemOnNewShelf.status, 201);
    const shelfItem = await itemOnNewShelf.json() as { id: number };
    itemIds.push(shelfItem.id);
    const shelfFilteredItems = await request(`/catalog/items?shelfId=${encodeURIComponent(createdShelf.id)}`);
    assert.equal(shelfFilteredItems.status, 200);
    assert.equal((await shelfFilteredItems.json() as Array<{ id: number }>).some((item) => item.id === shelfItem.id), true);
    await request(`/catalog/items/${shelfItem.id}`, { method: "DELETE" });
    itemIds = itemIds.filter((itemId) => itemId !== shelfItem.id);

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

  test("rejects expired and tampered owner cookies across all protected routes without modifying the database", async () => {
    const [pendingSubmission] = await db
      .insert(catalogSubmissionsTable)
      .values({
        title: `${marker}-cookie-pending`,
        sourceUrl: `https://owner-review.example.test/${marker}-cookie-pending`,
        category: "Compilations",
        contributor: "Cookie guard contributor",
        description: "Pending submission that must stay pending.",
      })
      .returning();
    submissionIds.push(pendingSubmission.id);

    const originalTitle = `${marker}-cookie-item`;
    const originalDescription = "Published item that must stay unchanged.";
    const [publishedItem] = await db
      .insert(catalogItemsTable)
      .values({
        title: originalTitle,
        sourceUrl: `https://owner-review.example.test/${marker}-cookie-item`,
        category: "Compilations",
        contributor: "Cookie guard owner",
        description: originalDescription,
      })
      .returning();
    itemIds.push(publishedItem.id);

    const beforeCount = (await (await request("/catalog/summary")).json() as { totalItems: number }).totalItems;

    const expiredToken = createOwnerSession(Date.now() - ownerSessionMaxAgeMs - 60_000);
    const validToken = createOwnerSession();
    const [payload, signature] = validToken.split(".");
    const tamperedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
    const tamperedToken = `${payload}.${tamperedSignature}`;

    const invalidCookies = [
      { label: "expired", cookie: `${ownerSessionCookie}=${expiredToken}` },
      { label: "tampered", cookie: `${ownerSessionCookie}=${tamperedToken}` },
    ];

    for (const { label, cookie } of invalidCookies) {
      const requestWithCookie = (path: string, options: RequestInit = {}) => {
        const headers = new Headers(options.headers);
        if (options.method && options.method !== "GET") headers.set("Origin", baseUrl);
        headers.set("Cookie", cookie);
        return fetch(`${baseUrl}/api${path}`, { ...options, headers });
      };

      const sessionRes = await requestWithCookie("/admin/session");
      assert.equal(sessionRes.status, 200, `${label}: session check status`);
      assert.deepEqual(await sessionRes.json(), { authenticated: false }, `${label}: session must be unauthenticated`);

      const inboxRes = await requestWithCookie("/admin/submissions");
      assert.equal(inboxRes.status, 401, `${label}: GET /admin/submissions`);

      const approveRes = await requestWithCookie(`/admin/submissions/${pendingSubmission.id}/approve`, {
        method: "POST",
      });
      assert.equal(approveRes.status, 401, `${label}: POST /admin/submissions/:id/approve`);

      const declineRes = await requestWithCookie(`/admin/submissions/${pendingSubmission.id}/decline`, {
        method: "POST",
      });
      assert.equal(declineRes.status, 401, `${label}: POST /admin/submissions/:id/decline`);

      const createRes = await requestWithCookie("/catalog/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${marker}-${label}-unauthorized-create`,
          sourceUrl: `https://owner-review.example.test/${marker}-${label}-create`,
          category: "Compilations",
        }),
      });
      assert.equal(createRes.status, 401, `${label}: POST /catalog/items`);

      const editRes = await requestWithCookie(`/catalog/items/${publishedItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${marker}-${label}-unauthorized-edit`,
          description: "Must not be saved.",
        }),
      });
      assert.equal(editRes.status, 401, `${label}: PATCH /catalog/items/:id`);

      const deleteRes = await requestWithCookie(`/catalog/items/${publishedItem.id}`, {
        method: "DELETE",
      });
      assert.equal(deleteRes.status, 401, `${label}: DELETE /catalog/items/:id`);
    }

    const [submissionAfter] = await db
      .select()
      .from(catalogSubmissionsTable)
      .where(eq(catalogSubmissionsTable.id, pendingSubmission.id))
      .limit(1);
    assert.ok(submissionAfter);
    assert.equal(submissionAfter.status, "pending");
    assert.equal(submissionAfter.reviewedAt, null);
    assert.equal(submissionAfter.approvedCatalogItemId, null);

    const [itemAfter] = await db
      .select()
      .from(catalogItemsTable)
      .where(eq(catalogItemsTable.id, publishedItem.id))
      .limit(1);
    assert.ok(itemAfter);
    assert.equal(itemAfter.title, originalTitle);
    assert.equal(itemAfter.description, originalDescription);

    const afterCount = (await (await request("/catalog/summary")).json() as { totalItems: number }).totalItems;
    assert.equal(afterCount, beforeCount);
  });

  test("applies owner edits on approval, rejects invalid edits without publishing, and keeps guest/declined isolation intact", async () => {
    const editedMarker = `${marker}-edited`;
    const [pendingSubmission] = await db
      .insert(catalogSubmissionsTable)
      .values({
        title: `${editedMarker}-rough-title`,
        sourceUrl: `https://owner-review.example.test/${editedMarker}-source`,
        category: "Compilations",
        extraCategories: ["Books & Libraries"],
        imageUrl: null,
        description: "Rough guest description.",
        contributor: "Guest Suggester",
        tags: [`topic:${editedMarker}-rough`],
        topics: ["visual reference"],
        mediums: ["Digital"],
        formats: ["Directory"],
      })
      .returning();
    submissionIds.push(pendingSubmission.id);

    const unauthenticatedEditedApprove = await request(`/admin/submissions/${pendingSubmission.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Unauthorized override" }),
    });
    assert.equal(unauthenticatedEditedApprove.status, 401);

    const loginResponse = await request("/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ownerEmail, password: ownerPassword }),
    });
    assert.equal(loginResponse.status, 200);
    const setCookie = loginResponse.headers.get("set-cookie");
    assert.ok(setCookie);
    ownerCookie = setCookie.split(";")[0];

    try {
      const blankTitleRes = await request(`/admin/submissions/${pendingSubmission.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "   " }),
      });
      assert.equal(blankTitleRes.status, 400);

      const badDateRangeRes = await request(`/admin/submissions/${pendingSubmission.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dateStart: 1990, dateEnd: 1980 }),
      });
      assert.equal(badDateRangeRes.status, 400);

      const badThumbnailRes = await request(`/admin/submissions/${pendingSubmission.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: "javascript:alert(1)" }),
      });
      assert.equal(badThumbnailRes.status, 400);

      const [stillPending] = await db
        .select()
        .from(catalogSubmissionsTable)
        .where(eq(catalogSubmissionsTable.id, pendingSubmission.id))
        .limit(1);
      assert.equal(stillPending?.status, "pending");

      const editedPayload = {
        title: `Polished ${editedMarker}`,
        category: "Typography & Type",
        extraCategories: ["Typography & Type", "Graphic Design", "Graphic Design"],
        tags: [`topic:${editedMarker}-polished`, "format:archive"],
        imageUrl: `https://owner-review.example.test/${editedMarker}-thumb.png`,
        description: "Polished owner description ready for publication.",
        contributor: "Guest Suggester (edited)",
        dateStart: 1975,
        dateEnd: 1995,
      };
      const approveRes = await request(`/admin/submissions/${pendingSubmission.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editedPayload),
      });
      assert.equal(approveRes.status, 201);
      const published = await approveRes.json() as {
        id: number;
        title: string;
        category: string;
        extraCategories: string[];
        tags: string[];
        imageUrl: string | null;
        description: string | null;
        contributor: string | null;
        dateStart: number | null;
        dateEnd: number | null;
      };
      itemIds.push(published.id);

      assert.equal(published.title, editedPayload.title);
      assert.equal(published.category, "Typography & Type");
      assert.deepEqual(published.extraCategories, ["Graphic Design"]);
      assert.deepEqual(published.tags, [`topic:${editedMarker}-polished`, "format:archive"]);
      assert.equal(published.imageUrl, editedPayload.imageUrl);
      assert.equal(published.description, editedPayload.description);
      assert.equal(published.contributor, editedPayload.contributor);
      assert.equal(published.dateStart, 1975);
      assert.equal(published.dateEnd, 1995);

      const [approvedSubmission] = await db
        .select()
        .from(catalogSubmissionsTable)
        .where(eq(catalogSubmissionsTable.id, pendingSubmission.id))
        .limit(1);
      assert.equal(approvedSubmission?.status, "approved");
      assert.equal(approvedSubmission?.approvedCatalogItemId, published.id);
      assert.ok(approvedSubmission?.reviewedAt);

      const publicItemRes = await request(`/catalog/items/${published.id}`);
      assert.equal(publicItemRes.status, 200);
      const publicItem = await publicItemRes.json() as { title: string; category: string; description: string | null };
      assert.equal(publicItem.title, editedPayload.title);
      assert.equal(publicItem.category, "Typography & Type");
      assert.equal(publicItem.description, editedPayload.description);
    } finally {
      await request("/admin/logout", { method: "POST" });
      ownerCookie = "";
    }
  });

  test("rate limits repeated wrong owner passwords per forwarded IP and resets the bucket on valid login", async () => {
    const loginFromIp = (forwardedIp: string, password: string) =>
      fetch(`${baseUrl}/api/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: baseUrl,
          "X-Forwarded-For": forwardedIp,
        },
        body: JSON.stringify({ email: ownerEmail, password }),
      });

    const lockedIp = "203.0.113.10";
    const otherIp = "203.0.113.20";
    const resetIp = "203.0.113.30";

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await loginFromIp(lockedIp, `wrong-password-${attempt}`);
      assert.equal(res.status, 401, `attempt ${attempt} should return 401`);
    }

    const sixthInvalid = await loginFromIp(lockedIp, "wrong-password-6");
    assert.equal(sixthInvalid.status, 429);
    const sixthValidWhileLocked = await loginFromIp(lockedIp, ownerPassword);
    assert.equal(sixthValidWhileLocked.status, 429);

    const otherIpLogin = await loginFromIp(otherIp, ownerPassword);
    assert.equal(otherIpLogin.status, 200);
    assert.deepEqual(await otherIpLogin.json(), { authenticated: true });

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = await loginFromIp(resetIp, `wrong-before-reset-${attempt}`);
      assert.equal(res.status, 401, `pre-reset attempt ${attempt} should return 401`);
    }
    const validResetLogin = await loginFromIp(resetIp, ownerPassword);
    assert.equal(validResetLogin.status, 200);
    assert.deepEqual(await validResetLogin.json(), { authenticated: true });

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await loginFromIp(resetIp, `wrong-after-reset-${attempt}`);
      assert.equal(res.status, 401, `post-reset attempt ${attempt} should return 401 because bucket cleared`);
    }
    const lockedAfterReset = await loginFromIp(resetIp, "wrong-after-reset-6");
    assert.equal(lockedAfterReset.status, 429);
  });

  test("rejects cross-origin owner mutations across approve, decline, edit, delete, and logout without changing the database", async () => {
    const [pendingSubmission] = await db
      .insert(catalogSubmissionsTable)
      .values({
        title: `${marker}-cors-pending`,
        sourceUrl: `https://owner-review.example.test/${marker}-cors-pending`,
        category: "Compilations",
        contributor: "CORS guard contributor",
        description: "Pending submission that must stay pending.",
      })
      .returning();
    submissionIds.push(pendingSubmission.id);

    const originalTitle = `${marker}-cors-item`;
    const originalDescription = "Published item that must stay unchanged on cross-origin requests.";
    const [publishedItem] = await db
      .insert(catalogItemsTable)
      .values({
        title: originalTitle,
        sourceUrl: `https://owner-review.example.test/${marker}-cors-item`,
        category: "Compilations",
        contributor: "CORS guard owner",
        description: originalDescription,
      })
      .returning();
    itemIds.push(publishedItem.id);

    const beforeCount = (await (await request("/catalog/summary")).json() as { totalItems: number }).totalItems;
    const validCookie = `${ownerSessionCookie}=${createOwnerSession()}`;

    const crossOriginRequest = (path: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers);
      headers.set("Origin", "https://untrusted.example.test");
      headers.set("Cookie", validCookie);
      return fetch(`${baseUrl}/api${path}`, { ...options, headers });
    };

    const approveRes = await crossOriginRequest(`/admin/submissions/${pendingSubmission.id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Hijacked approval" }),
    });
    assert.equal(approveRes.status, 403);

    const declineRes = await crossOriginRequest(`/admin/submissions/${pendingSubmission.id}/decline`, {
      method: "POST",
    });
    assert.equal(declineRes.status, 403);

    const editRes = await crossOriginRequest(`/catalog/items/${publishedItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Hijacked edit", description: "Must not save." }),
    });
    assert.equal(editRes.status, 403);

    const deleteRes = await crossOriginRequest(`/catalog/items/${publishedItem.id}`, {
      method: "DELETE",
    });
    assert.equal(deleteRes.status, 403);

    const logoutRes = await crossOriginRequest("/admin/logout", {
      method: "POST",
    });
    assert.equal(logoutRes.status, 403);
    assert.equal(logoutRes.headers.get("set-cookie"), null);

    const sessionStillValid = await fetch(`${baseUrl}/api/admin/session`, {
      headers: { Cookie: validCookie },
    });
    assert.equal(sessionStillValid.status, 200);
    assert.deepEqual(await sessionStillValid.json(), { authenticated: true });

    const [submissionAfter] = await db
      .select()
      .from(catalogSubmissionsTable)
      .where(eq(catalogSubmissionsTable.id, pendingSubmission.id))
      .limit(1);
    assert.ok(submissionAfter);
    assert.equal(submissionAfter.status, "pending");
    assert.equal(submissionAfter.reviewedAt, null);
    assert.equal(submissionAfter.approvedCatalogItemId, null);

    const [itemAfter] = await db
      .select()
      .from(catalogItemsTable)
      .where(eq(catalogItemsTable.id, publishedItem.id))
      .limit(1);
    assert.ok(itemAfter);
    assert.equal(itemAfter.title, originalTitle);
    assert.equal(itemAfter.description, originalDescription);

    const afterCount = (await (await request("/catalog/summary")).json() as { totalItems: number }).totalItems;
    assert.equal(afterCount, beforeCount);
  });
});
