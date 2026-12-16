import assert from "node:assert/strict";
import test from "node:test";
import { brotliCompressSync, deflateSync, gzipSync } from "node:zlib";
import {
  CatalogInspectError,
  boundInspectFacets,
  boundInspectTags,
  decodeHtmlResponseBody,
} from "./catalog-inspector";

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

test("caps inferred facets and tags to the link preview schema limits", () => {
  const manyTopics = Array.from({ length: 20 }, (_, i) => `Topic ${i + 1}`);
  const facets = boundInspectFacets({
    topics: manyTopics,
    mediums: Array.from({ length: 15 }, (_, i) => `Medium ${i + 1}`),
    formats: ["Archive"],
    periods: [],
    dateStart: 2020,
    dateEnd: 1990,
    places: [],
    creators: [],
    sourceType: "Independent website",
    collectionType: "Reference index",
  });
  assert.equal(facets.topics.length, 12);
  assert.equal(facets.mediums.length, 12);
  assert.equal(facets.dateStart, 1990);
  assert.equal(facets.dateEnd, 2020);

  const manyTags = Array.from({ length: 20 }, (_, i) => `topic:item-${i + 1}`);
  const tags = boundInspectTags(["invalid tag", ...manyTags]);
  assert.equal(tags.length, 12);
  assert.equal(tags[0], "topic:item-1");
});
