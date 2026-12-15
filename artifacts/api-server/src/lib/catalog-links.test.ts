import assert from "node:assert/strict";
import test from "node:test";
import {
  buildReplacementCandidates,
  classifyLinkOutcome,
  findWorkingReplacement,
  formatLinkAuditMarkdown,
  probeCatalogUrl,
  type LinkAuditEntry,
} from "./catalog-links";

test("classifies working 200 responses and redirects separately", () => {
  const ok = classifyLinkOutcome({
    originalUrl: "https://example.com/archive",
    finalUrl: "https://example.com/archive/",
    statusCode: 200,
    statusChain: [200],
    headers: { "content-type": "text/html" },
    bodySnippet: "<html><head><title>Graphic Archive</title></head></html>",
  });
  assert.equal(ok.status, "ok");
  assert.equal(ok.pageTitle, "Graphic Archive");

  const redirected = classifyLinkOutcome({
    originalUrl: "http://example.com/old",
    finalUrl: "https://example.com/new",
    statusCode: 200,
    statusChain: [301, 200],
    headers: { "content-type": "text/html" },
    bodySnippet: "<html><head><title>New Archive</title></head></html>",
  });
  assert.equal(redirected.status, "redirected");
});

test("separates confirmed missing pages from anti-bot blocks and transient errors", () => {
  const missing404 = classifyLinkOutcome({
    originalUrl: "https://example.com/gone",
    finalUrl: "https://example.com/gone",
    statusCode: 404,
    statusChain: [404],
    headers: {},
    bodySnippet: "<html><title>404 Not Found</title></html>",
  });
  assert.equal(missing404.status, "confirmed_missing");

  const soft404 = classifyLinkOutcome({
    originalUrl: "https://example.com/missing",
    finalUrl: "https://example.com/missing",
    statusCode: 200,
    statusChain: [200],
    headers: { "content-type": "text/html" },
    bodySnippet: "<html><head><title>Page Not Found — Archive</title></head></html>",
  });
  assert.equal(soft404.status, "confirmed_missing");

  const deadDomain = classifyLinkOutcome({
    originalUrl: "https://does-not-exist.invalid/",
    finalUrl: "https://does-not-exist.invalid/",
    statusCode: null,
    statusChain: [],
    headers: {},
    bodySnippet: "",
    errorCode: "ENOTFOUND",
    errorMessage: "getaddrinfo ENOTFOUND does-not-exist.invalid",
  });
  assert.equal(deadDomain.status, "confirmed_missing");

  const cloudflareBlock = classifyLinkOutcome({
    originalUrl: "https://protected.example.com/",
    finalUrl: "https://protected.example.com/",
    statusCode: 403,
    statusChain: [403],
    headers: { server: "cloudflare", "cf-mitigated": "challenge" },
    bodySnippet: "<html><title>Just a moment...</title></html>",
  });
  assert.equal(cloudflareBlock.status, "blocked");

  const rateLimited = classifyLinkOutcome({
    originalUrl: "https://busy.example.com/",
    finalUrl: "https://busy.example.com/",
    statusCode: 429,
    statusChain: [429],
    headers: {},
    bodySnippet: "Too Many Requests",
  });
  assert.equal(rateLimited.status, "blocked");

  const serverError = classifyLinkOutcome({
    originalUrl: "https://flaky.example.com/",
    finalUrl: "https://flaky.example.com/",
    statusCode: 503,
    statusChain: [503],
    headers: {},
    bodySnippet: "Service Unavailable",
  });
  assert.equal(serverError.status, "transient");

  const timeout = classifyLinkOutcome({
    originalUrl: "https://slow.example.com/",
    finalUrl: "https://slow.example.com/",
    statusCode: null,
    statusChain: [],
    headers: {},
    bodySnippet: "",
    errorCode: "ETIMEDOUT",
    errorMessage: "The operation was aborted",
  });
  assert.equal(timeout.status, "transient");
});

test("builds high-confidence and review replacement candidates without duplicating original", () => {
  const candidates = buildReplacementCandidates("http://example.com/posters/index.html?utm_source=test");
  assert.ok(candidates.some((c) => c.kind === "https_upgrade" && c.confidence === "high" && c.url.startsWith("https://")));
  assert.ok(candidates.some((c) => c.kind === "www_toggle" && c.confidence === "high" && c.url.includes("www.example.com")));
  assert.ok(candidates.some((c) => c.kind === "path_cleanup" && c.confidence === "high" && c.url === "http://example.com/posters/"));
  assert.ok(candidates.some((c) => c.kind === "site_root" && c.confidence === "review" && c.url === "https://example.com/"));
});

test("probeCatalogUrl follows redirects manually and detects redirect loops", async () => {
  const responses = new Map<string, Response>([
    ["http://example.com/old", new Response(null, { status: 301, headers: { location: "https://example.com/new" } })],
    ["https://example.com/new", new Response("<html><title>Found</title></html>", { status: 200, headers: { "content-type": "text/html" } })],
    ["https://loop.example.com/a", new Response(null, { status: 302, headers: { location: "/b" } })],
    ["https://loop.example.com/b", new Response(null, { status: 302, headers: { location: "/a" } })],
  ]);
  const mockFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    const res = responses.get(url);
    if (!res) return new Response("Not Found", { status: 404 });
    return res.clone();
  }) as typeof fetch;

  const redirected = await probeCatalogUrl("http://example.com/old", { fetchImpl: mockFetch });
  assert.equal(redirected.status, "redirected");
  assert.equal(redirected.finalUrl, "https://example.com/new");
  assert.deepEqual(redirected.statusChain, [301, 200]);

  const loop = await probeCatalogUrl("https://loop.example.com/a", { fetchImpl: mockFetch });
  assert.equal(loop.status, "transient");
  assert.match(loop.reason, /Redirect loop/);

  const abortFetch = (async () => {
    const err = new DOMException("The operation was aborted", "AbortError");
    throw err;
  }) as unknown as typeof fetch;
  const aborted = await probeCatalogUrl("https://timeout.example.com/", { fetchImpl: abortFetch });
  assert.equal(aborted.status, "transient");
});

test("findWorkingReplacement prefers high-confidence replacements and falls back to Wayback", async () => {
  const mockFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url === "https://example.com/archive") {
      return new Response("<html><title>Archive</title></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    if (url.startsWith("https://archive.org/wayback/available?")) {
      return new Response(
        JSON.stringify({
          archived_snapshots: {
            closest: {
              available: true,
              status: "200",
              timestamp: "20240501120000",
              url: "http://web.archive.org/web/20240501120000/https://dead.example.com/item",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    return new Response("Not Found", { status: 404 });
  }) as typeof fetch;

  const upgraded = await findWorkingReplacement("http://example.com/archive", { fetchImpl: mockFetch });
  assert.equal(upgraded?.kind, "https_upgrade");
  assert.equal(upgraded?.confidence, "high");
  assert.equal(upgraded?.url, "https://example.com/archive");

  const archived = await findWorkingReplacement("https://dead.example.com/item", { fetchImpl: mockFetch });
  assert.equal(archived?.kind, "wayback");
  assert.equal(archived?.confidence, "review");
  assert.equal(archived?.url, "https://web.archive.org/web/20240501120000/https://dead.example.com/item");
});

test("formatLinkAuditMarkdown separates replacements, owner review items, redirects, blocks, and transient errors", () => {
  const entries: LinkAuditEntry[] = [
    {
      id: 1,
      title: "Upgraded Archive",
      category: "Posters",
      sourceUrl: "http://example.com/posters",
      check: {
        originalUrl: "http://example.com/posters",
        finalUrl: "http://example.com/posters",
        status: "confirmed_missing",
        statusCode: 404,
        statusChain: [404],
        reason: "HTTP 404",
        pageTitle: null,
      },
      replacement: {
        url: "https://example.com/posters",
        kind: "https_upgrade",
        confidence: "high",
        note: "Upgraded http:// to https://",
      },
    },
    {
      id: 2,
      title: "Missing Archive",
      category: "Books",
      sourceUrl: "https://gone.example.com/book",
      check: {
        originalUrl: "https://gone.example.com/book",
        finalUrl: "https://gone.example.com/book",
        status: "confirmed_missing",
        statusCode: 404,
        statusChain: [404],
        reason: "HTTP 404",
        pageTitle: null,
      },
      replacement: null,
    },
    {
      id: 3,
      title: "Blocked Archive",
      category: "Typography",
      sourceUrl: "https://waf.example.com/",
      check: {
        originalUrl: "https://waf.example.com/",
        finalUrl: "https://waf.example.com/",
        status: "blocked",
        statusCode: 403,
        statusChain: [403],
        reason: "Access denied / anti-bot response (HTTP 403)",
        pageTitle: null,
      },
      replacement: null,
    },
  ];

  const report = formatLinkAuditMarkdown(entries, new Date("2026-12-15T00:00:00.000Z"));
  assert.match(report, /Confirmed missing with direct replacement \| 1/);
  assert.match(report, /Confirmed missing with no replacement \| 1/);
  assert.match(report, /Anti-bot \/ access-denied.*\| 1/);
  assert.match(report, /#1 Upgraded Archive/);
  assert.match(report, /#2 Missing Archive/);
  assert.match(report, /#3 Blocked Archive/);
});
