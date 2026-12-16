import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  findCatalogShelfByLegacyName,
  getCatalogGroupCategoryNames,
  getCatalogShelfCategoryNames,
  getCatalogShelfGroup,
  groupCatalogCategories,
  normalizeCatalogShelfName,
  normalizeCatalogShelfNameKey,
} from "./catalog-shelves";

describe("catalog shelf identifiers", () => {
  test("maps the current category names to stable IDs", () => {
    assert.equal(findCatalogShelfByLegacyName("Creative Tools")?.id, "tools");
    assert.equal(findCatalogShelfByLegacyName("Tools")?.id, "tools");
    assert.deepEqual(
      getCatalogShelfCategoryNames("creative-tools", ["Tools", "Creative Tools"]),
      ["Tools", "Creative Tools"],
    );
    assert.deepEqual(
      getCatalogShelfCategoryNames("tools", ["Tools"]),
      ["Tools", "Creative Tools"],
    );
  });

  test("merges legacy Creative Tools counts under Tools", () => {
    assert.deepEqual(
      groupCatalogCategories([
        { name: "Tools", count: 51 },
        { name: "Creative Tools", count: 88 },
      ]),
      [{
        id: "tools",
        name: "Tools",
        count: 139,
        legacyNames: ["Creative Tools"],
        groupId: "tools-directories",
        groupName: "Tools & Directories",
        iconId: null,
      }],
    );
  });

  test("registers the approved topical shelves in their groups", () => {
    for (const name of [
      "Logos & Identity",
      "Layout & Grids",
      "Nature & Landscape",
      "Bodies & Faces",
      "Art Direction",
      "Digital Assets",
      "3D Assets",
    ]) {
      assert.ok(findCatalogShelfByLegacyName(name), `${name} should have a stable shelf`);
      assert.notEqual(getCatalogShelfGroup(name).id, "other", `${name} should belong to a group`);
    }
  });

  test("carries an owner-selected icon through category grouping", () => {
    const categories = groupCatalogCategories(
      [{ name: "Reference Shelf", count: 0 }],
      [{ id: "custom-reference-shelf", name: "Reference Shelf", legacyNames: [], iconId: "content-files-folder-open" }],
    );
    assert.equal(categories[0].groupId, "other");
    assert.equal(categories[0].iconId, "content-files-folder-open");
    assert.equal(normalizeCatalogShelfName("  Reference   Shelf  "), "Reference Shelf");
    assert.equal(normalizeCatalogShelfNameKey("  REFERENCE   Shelf  "), "reference shelf");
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
        groupId: "tools-directories",
        groupName: "Tools & Directories",
        iconId: null,
      }],
    );
  });
});

describe("catalog shelf groups", () => {
  test("puts known and custom shelves in their groups, and unlisted shelves in Other", () => {
    assert.equal(getCatalogShelfGroup("Posters").id, "print-paper");
    assert.equal(getCatalogShelfGroup("light installations").id, "art-space-stage");
    assert.equal(getCatalogShelfGroup("A Brand New Shelf").id, "other");
  });

  test("orders categories by group, then name", () => {
    const ordered = groupCatalogCategories([
      { name: "Tools", count: 1 },
      { name: "Typography", count: 1 },
      { name: "Posters", count: 1 },
      { name: "Ephemera", count: 1 },
      { name: "Unsorted Things", count: 1 },
    ]).map(({ name, groupId }) => `${groupId}/${name}`);
    assert.deepEqual(ordered, [
      "print-paper/Ephemera",
      "print-paper/Posters",
      "design-type/Typography",
      "tools-directories/Tools",
      "other/Unsorted Things",
    ]);
  });

  test("lists the stored categories in a group and rejects unknown groups", () => {
    const stored = ["Posters", "Signs", "Typography", "Mystery Shelf"];
    assert.deepEqual(getCatalogGroupCategoryNames("print-paper", stored), ["Posters", "Signs"]);
    assert.deepEqual(getCatalogGroupCategoryNames("other", stored), ["Mystery Shelf"]);
    assert.equal(getCatalogGroupCategoryNames("not-a-group", stored), null);
  });
});
