import assert from "node:assert/strict";
import test from "node:test";
import { brotliCompressSync, deflateSync, gzipSync } from "node:zlib";
import { CatalogInspectError, decodeHtmlResponseBody } from "./catalog-inspector";

const html = Buffer.from("<!doctype html><title>Archive</title>");

test("decodes compressed public-page responses", () => {
  assert.deepEqual(decodeHtmlResponseBody(gzipSync(html), "gzip"), html);
  assert.deepEqual(decodeHtmlResponseBody(deflateSync(html), "deflate"), html);
  assert.deepEqual(decodeHtmlResponseBody(brotliCompressSync(html), "br"), html);
});

test("decodes stacked content encodings in reverse order", () => {
  const encoded = brotliCompressSync(gzipSync(html));
  assert.deepEqual(decodeHtmlResponseBody(encoded, "gzip, br"), html);
});

test("decodes a compressed page larger than the previous inspection limit", () => {
  const largePage = Buffer.alloc(1_700_000, 65);
  assert.deepEqual(
    decodeHtmlResponseBody(brotliCompressSync(largePage), "br"),
    largePage,
  );
});

test("rejects unsupported content encodings with a readable inspection error", () => {
  assert.throws(
    () => decodeHtmlResponseBody(html, "zstd"),
    (error: unknown) => error instanceof CatalogInspectError && error.statusCode === 422,
  );
});

test("reports oversized decompressed pages as too large", () => {
  const oversizedPage = brotliCompressSync(Buffer.alloc(2_200_000, 65));
  assert.throws(
    () => decodeHtmlResponseBody(oversizedPage, "br"),
    (error: unknown) => error instanceof CatalogInspectError && error.message === "That page is too large to preview.",
  );
});
