import assert from "node:assert/strict";
import test from "node:test";
import { canonicalCollectionType, remapCollectionType } from "./catalog-collection-types";
import { inferCatalogFacets, mergeCatalogFacets, slug } from "./catalog-facets";

test("merges near-synonyms into one shared type", () => {
  assert.equal(canonicalCollectionType("Film archive"), "Archive");
  assert.equal(canonicalCollectionType("Website gallery"), "Gallery");
  assert.equal(canonicalCollectionType("Photo gallery"), "Gallery");
  assert.equal(canonicalCollectionType("Reference index"), "Index");
  assert.equal(canonicalCollectionType("Website directory"), "Directory");
  assert.equal(canonicalCollectionType("Creative tool"), "Tool");
  assert.equal(canonicalCollectionType("Are.na channel"), "Moodboard");
  assert.equal(canonicalCollectionType("Print collection"), "Collection");
});

test("shelf-named types fall back to the shelf's kind, not the shelf's name", () => {
  assert.equal(canonicalCollectionType("Posters collection", "Posters"), "Collection");
  assert.equal(canonicalCollectionType("Advertising & Magazines collection", "Advertising & Magazines"), "Collection");
  assert.equal(canonicalCollectionType("Font Foundries collection", "Font Foundries"), "Portfolio");
  assert.equal(canonicalCollectionType("Blog Roll collection", "Blog Roll"), "Directory");
  assert.equal(canonicalCollectionType(null, "Website Inspiration"), "Gallery");
  assert.equal(canonicalCollectionType("", "Music"), "Collection");
});

test("remaps the stored type, its tag and the duplicate in Formats", () => {
  const result = remapCollectionType({
    category: "Posters",
    collectionType: "Posters collection",
    formats: ["poster", "Posters collection"],
    tags: ["topic:design", "format:poster", "format:posters-collection", "collection-type:posters-collection"],
  }, slug);
  assert.equal(result.collectionType, "Collection");
  assert.deepEqual(result.formats, ["poster"]);
  assert.deepEqual(result.tags, ["topic:design", "format:poster", "collection-type:collection"]);
  assert.equal(result.changed, true);
  const again = remapCollectionType(result, slug);
  assert.equal(again.changed, false);
});

test("new entries get a shared type and no copy in Formats", () => {
  const facets = inferCatalogFacets({ sourceUrl: "https://example.com", title: "Posters of Poland" }, "Posters");
  assert.equal(facets.collectionType, "Collection");
  assert.ok(!facets.formats.includes("Collection"));
  const typed = mergeCatalogFacets({ collectionType: "poster archive" }, { sourceUrl: "https://example.com", title: "x" }, "Posters");
  assert.equal(typed.collectionType, "Archive");
  const custom = mergeCatalogFacets({ collectionType: "Sticker swap" }, { sourceUrl: "https://example.com", title: "x" }, "Posters");
  assert.equal(custom.collectionType, "Sticker swap");
});
