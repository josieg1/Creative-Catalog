import assert from "node:assert/strict";
import test from "node:test";
import { planCatalogRetag, type CatalogRetagRow } from "./catalog-retag";
import { mergeCatalogFacets, tagsFromCatalogFacets } from "./catalog-facets";
import { defaultCatalogTags } from "./catalog-tags";
import { canonicalCatalogValues, catalogTagSlug, catalogVocabulary, inferCatalogTopics, isApprovedCatalogValue } from "./catalog-vocabulary";
import { catalogValueReviewDecisions } from "./catalog-value-review";

let nextId = 1;
function row(values: Partial<CatalogRetagRow> = {}): CatalogRetagRow {
  return {
    id: nextId++,
    title: `Catalog entry ${nextId}`,
    sourceUrl: `https://example.org/${nextId}`,
    category: "Compilations",
    description: null,
    tags: [],
    topics: [],
    mediums: [],
    formats: [],
    periods: [],
    places: [],
    creators: [],
    sourceType: null,
    collectionType: null,
    ...values,
  };
}

test("canonicalizes approved synonyms and leaves unknown values visible", () => {
  assert.deepEqual(canonicalCatalogValues("topic", "graphic design"), ["Graphic Design"]);
  assert.deepEqual(canonicalCatalogValues("topic", "music"), ["Music"]);
  assert.deepEqual(canonicalCatalogValues("topic", "design studios"), ["Design Studios"]);
  assert.deepEqual(canonicalCatalogValues("medium", "web"), ["Digital"]);
  assert.deepEqual(canonicalCatalogValues("topic", "unlisted specialty"), ["unlisted specialty"]);
});

test("records an explicit map, add, or keep decision for all 130 reviewed values", () => {
  assert.equal(catalogValueReviewDecisions.length, 130);
  const keys = catalogValueReviewDecisions.map(({ group, value }) => `${group}\u0000${value.toLowerCase()}`);
  assert.equal(new Set(keys).size, keys.length);

  for (const decision of catalogValueReviewDecisions) {
    if (decision.decision === "keep") {
      assert.deepEqual(canonicalCatalogValues(decision.group, decision.value), [decision.value]);
      assert.equal(isApprovedCatalogValue(decision.group, decision.value), false);
      continue;
    }
    assert.ok(catalogVocabulary[decision.group].some(({ canonical }) => canonical === decision.target));
    assert.deepEqual(canonicalCatalogValues(decision.group, decision.value), [decision.target]);
    assert.equal(isApprovedCatalogValue(decision.group, decision.value), true);
  }

  const rows = catalogValueReviewDecisions.map((decision) => row({
    ...(decision.group === "topic" ? { topics: [decision.value] } : {}),
    ...(decision.group === "medium" ? { mediums: [decision.value] } : {}),
    ...(decision.group === "format" ? { formats: [decision.value] } : {}),
  }));
  const plan = planCatalogRetag(rows);
  assert.deepEqual(plan.unmappedValues, []);
  assert.equal(plan.reviewedKeepValues.length, catalogValueReviewDecisions.filter(({ decision }) => decision === "keep").length);

  for (const { row: before, next } of plan.updates) {
    for (const group of ["topic", "medium", "format"] as const) {
      const facetKey = group === "topic" ? "topics" : group === "medium" ? "mediums" : "formats";
      const values = next[facetKey];
      for (const value of values) assert.ok(next.tags.includes(`${group}:${catalogTagSlug(value)}`));
      const original = before[facetKey][0];
      const originalDecision = catalogValueReviewDecisions.find((entry) => entry.group === group && entry.value === original);
      if (originalDecision?.decision === "keep") assert.deepEqual(values, [original]);
    }
  }
});

test("creates nonempty and bounded tag slugs for symbol-only and long names", () => {
  assert.match(catalogTagSlug("🔪 ⛓"), /^u[0-9a-f]+-u[0-9a-f]+-u[0-9a-f]+$/);
  assert.ok(catalogTagSlug("A creator name that exceeds the maximum tag value length by quite a lot").length <= 44);
  const item = row({ creators: ["🔪 ⛓"], tags: [`creator:${catalogTagSlug("🔪 ⛓")}`] });
  const next = planCatalogRetag([item]).updates[0]?.next ?? item;
  assert.deepEqual(next.creators, ["🔪 ⛓"]);
});

test("splits compound topic and format values into shared values", () => {
  assert.deepEqual(canonicalCatalogValues("topic", "logo + wordmark"), ["Brand Identity", "Logos"]);
  assert.deepEqual(canonicalCatalogValues("format", "svg-generator-directory"), ["Generator", "Directory"]);
  assert.deepEqual(canonicalCatalogValues("format", "3d-scan-archive"), ["Scans", "Archive"]);
});

test("keeps one-off topics and detailed source and collection types", () => {
  const item = row({
    topics: ["Obscure named subject"],
    sourceType: "Independent tool maker",
    collectionType: "Custom interactive experiment",
  });
  const plan = planCatalogRetag([item]);
  const next = plan.updates[0]?.next ?? item;
  assert.deepEqual(next.topics, ["Obscure named subject"]);
  assert.equal(next.sourceType, "Independent tool maker");
  assert.equal(next.collectionType, "Custom interactive experiment");
  assert.ok(next.tags.includes("topic:obscure-named-subject"));
  assert.ok(next.tags.includes("source-type:independent-tool-maker"));
  assert.ok(next.tags.includes("collection-type:custom-interactive-experiment"));
});

test("Are.na topics come only from title, channel address, and description evidence", () => {
  const item = row({
    title: "Logo and wordmark studies",
    sourceUrl: "https://www.are.na/studio/logo-wordmark-research-abc123",
    description: "A channel about lettering and visual references.",
    tags: ["topic:visual-research", "topic:unrelated-topic", "format:arena-channel"],
    topics: ["Visual research", "Unrelated topic"],
  });
  const plan = planCatalogRetag([item]);
  const next = plan.updates[0]?.next ?? item;
  assert.ok(next.topics.includes("Brand Identity"));
  assert.ok(next.topics.includes("Logos"));
  assert.ok(next.topics.includes("Lettering"));
  assert.ok(!next.topics.includes("Visual Research"));
  assert.ok(!next.topics.includes("Unrelated topic"));
  assert.ok(next.tags.includes("format:are-na-channel"));
});

test("does not infer Are.na topics from an ambiguous opening-item list", () => {
  const item = row({
    title: "A channel",
    sourceUrl: "https://www.are.na/someone/channel-abc123",
    description: "Opening selections include a poster; Logo archive creates rare wordmark pages.",
  });
  const plan = planCatalogRetag([item]);
  const next = plan.updates[0]?.next ?? item;
  assert.deepEqual(next.topics, []);
});

test("topic inference uses phrase boundaries and does not label generic design text", () => {
  assert.deepEqual(inferCatalogTopics("A channel about a grid system and nature studies"), ["Grid Systems", "Nature & Landscape"]);
  assert.deepEqual(inferCatalogTopics("A well-designed archive of ordinary objects"), []);
});

test("default Are.na tags do not assign a generic shelf topic and facet tags have no topic cap", () => {
  assert.deepEqual(defaultCatalogTags("Compilations", "https://www.are.na/someone/mixed-board"), [
    "format:are-na-channel",
    "source:are-na",
  ]);
  const tags = tagsFromCatalogFacets({
    topics: ["Nature & Landscape", "Grid Systems", "Brand Identity"],
    mediums: ["Digital", "Photography"],
    formats: ["Archive", "Tool", "Generator"],
    periods: [],
    dateStart: null,
    dateEnd: null,
    places: [],
    creators: [],
    sourceType: null,
    collectionType: null,
  }, "Compilations", "https://example.org");
  assert.ok(tags.includes("topic:nature-and-landscape"));
  assert.ok(tags.includes("topic:grid-systems"));
  assert.ok(tags.includes("topic:brand-identity"));
  assert.ok(tags.includes("medium:photography"));
  assert.ok(tags.includes("format:generator"));
});

test("facet columns and tags are synchronized after retagging", () => {
  const item = row({
    title: "Flickr photo archive",
    sourceUrl: "https://www.flickr.com/photos/example",
    tags: ["topic:photography", "medium:web", "format:svg-generator-directory", "era:1953", "place:new-york", "creator:casey-reas"],
    topics: ["Photography"],
    mediums: ["Web"],
    formats: ["svg-generator-directory"],
    periods: ["1953"],
    places: ["New York"],
    creators: ["Casey Reas"],
  });
  const plan = planCatalogRetag([item]);
  const next = plan.updates[0]?.next ?? item;
  for (const value of next.topics) assert.ok(next.tags.includes(`topic:${value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`));
  for (const value of next.mediums) assert.ok(next.tags.includes(`medium:${value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`));
  assert.ok(next.tags.includes("medium:digital"));
  assert.ok(next.tags.includes("format:generator"));
  assert.ok(next.tags.includes("format:directory"));
  assert.ok(next.tags.includes("era:1950s"));
  assert.deepEqual(next.places, ["New York"]);
  assert.deepEqual(next.creators, ["Casey Reas"]);
});

test("new import values stay visible in facets and tags and appear as unreviewed", () => {
  const category = "Compilations";
  const sourceUrl = "https://example.org/unmapped-vocabulary";
  const unfamiliar = {
    topic: "Glacial Microtopography",
    medium: "Thermal Transfer Foil",
    format: "Field-note Folio",
  };
  const facets = mergeCatalogFacets({
    topics: [unfamiliar.topic],
    mediums: [unfamiliar.medium],
    formats: [unfamiliar.format],
  }, {
    sourceUrl,
    title: "Unfamiliar catalog item",
  }, category);
  const tags = tagsFromCatalogFacets(facets, category, sourceUrl);
  const imported = row({
    title: "Unfamiliar catalog item",
    sourceUrl,
    category,
    topics: facets.topics,
    mediums: facets.mediums,
    formats: facets.formats,
    tags,
  });

  assert.ok(imported.topics.includes(unfamiliar.topic));
  assert.ok(imported.tags.includes(`topic:${catalogTagSlug(unfamiliar.topic)}`));
  assert.ok(imported.mediums.includes(unfamiliar.medium));
  assert.ok(imported.tags.includes(`medium:${catalogTagSlug(unfamiliar.medium)}`));
  assert.ok(imported.formats.includes(unfamiliar.format));
  assert.ok(imported.tags.includes(`format:${catalogTagSlug(unfamiliar.format)}`));

  const preview = planCatalogRetag([imported]);
  const previewRow = preview.updates[0]?.next ?? imported;
  assert.ok(previewRow.topics.includes(unfamiliar.topic));
  assert.ok(previewRow.tags.includes(`topic:${catalogTagSlug(unfamiliar.topic)}`));
  assert.ok(previewRow.mediums.includes(unfamiliar.medium));
  assert.ok(previewRow.tags.includes(`medium:${catalogTagSlug(unfamiliar.medium)}`));
  assert.ok(previewRow.formats.includes(unfamiliar.format));
  assert.ok(previewRow.tags.includes(`format:${catalogTagSlug(unfamiliar.format)}`));
  assert.deepEqual(preview.unmappedValues, [
    { group: "format", value: unfamiliar.format, entries: 1 },
    { group: "medium", value: unfamiliar.medium, entries: 1 },
    { group: "topic", value: unfamiliar.topic, entries: 1 },
  ]);
});

test("flags place and creator near-duplicates without changing their values", () => {
  const rows = [
    row({ places: ["New York"] }),
    row({ places: ["York, New"] }),
    row({ creators: ["Ada Lovelace"] }),
    row({ creators: ["Lovelace Ada"] }),
  ];
  const plan = planCatalogRetag(rows);
  assert.deepEqual(plan.nearDuplicates, [
    { group: "place", values: ["New York", "York, New"] },
    { group: "creator", values: ["Ada Lovelace", "Lovelace Ada"] },
  ]);
  assert.deepEqual(plan.updates.map(({ next }) => next.places), [["New York"], ["York, New"], [], []]);
});

test("includes values recovered from tags in near-duplicate review", () => {
  const a = row({ tags: ["place:new-york"] });
  const b = row({ places: ["York, New"] });
  const plan = planCatalogRetag([a, b]);
  assert.deepEqual(plan.nearDuplicates, [
    { group: "place", values: ["New York", "York, New"] },
  ]);
});
