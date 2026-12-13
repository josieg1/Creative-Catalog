import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  findCatalogShelfByLegacyName,
  getCatalogShelfCategoryNames,
  groupCatalogCategories,
} from "./catalog-shelves";

describe("catalog shelf identifiers", () => {
  test("maps the current category names to stable IDs", () => {
    assert.equal(findCatalogShelfByLegacyName("Creative Tools")?.id, "creative-tools");
    assert.equal(findCatalogShelfByLegacyName("Tools")?.id, "tools");
    assert.deepEqual(
      getCatalogShelfCategoryNames("creative-tools", ["Creative Tools"]),
      ["Creative Tools"],
    );
    assert.deepEqual(
      getCatalogShelfCategoryNames("tools", ["Tools"]),
      ["Tools"],
    );
  });

  test("keeps a legacy shelf name connected to its ID after the display name changes", () => {
    const renamedShelves = [{
      id: "creative-tools",
      name: "Creative & Digital Tools",
      legacyNames: ["Creative Tools"],
    }];

    assert.equal(findCatalogShelfByLegacyName("Creative Tools", renamedShelves)?.id, "creative-tools");
    assert.deepEqual(
      getCatalogShelfCategoryNames(
        "creative-tools",
        ["Creative Tools", "Creative & Digital Tools"],
        renamedShelves,
      ),
      ["Creative & Digital Tools", "Creative Tools"],
    );
    assert.deepEqual(
      groupCatalogCategories([
        { name: "Creative Tools", count: 3 },
        { name: "Creative & Digital Tools", count: 2 },
      ], renamedShelves),
      [{
        id: "creative-tools",
        name: "Creative & Digital Tools",
        count: 5,
        legacyNames: ["Creative Tools"],
      }],
    );
  });
});
