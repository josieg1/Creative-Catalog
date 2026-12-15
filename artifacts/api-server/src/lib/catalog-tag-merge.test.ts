import assert from "node:assert/strict";
import test from "node:test";
import { planTagMerge, type TagMergeRow } from "./catalog-tag-merge";
import { slug } from "./catalog-facets";

let nextId = 1;
function row(tags: string[], columns: Partial<TagMergeRow> = {}): TagMergeRow {
  return { id: nextId++, title: `Item ${nextId}`, tags, topics: [], mediums: [], formats: [], periods: [], places: [], creators: [], sourceType: null, collectionType: null, ...columns };
}
const tagsOf = (plan: ReturnType<typeof planTagMerge>, item: TagMergeRow) => (plan.updates.find((u) => u.row.id === item.id)?.next ?? item).tags;

test("merges near-duplicate tags across entries", () => {
  const a = row(["topic:paper-goods"], { topics: ["Paper goods"] });
  const b = row(["topic:paper-good"], { topics: ["paper good"] });
  const c = row(["topic:goods-paper"], { topics: ["Goods, paper"] });
  const plan = planTagMerge([a, b, c], { slug });
  for (const item of [a, b, c]) assert.deepEqual(tagsOf(plan, item), ["topic:paper-goods"]);
  assert.equal(plan.after.topic, 1);
  assert.equal(plan.updates.find((u) => u.row.id === b.id)?.next.topics[0], "Paper goods");
});

test("splits compound tags into tags other entries use", () => {
  const a = row(["topic:stationery"]);
  const b = row(["topic:paper-goods"]);
  const c = row(["topic:stationery-and-paper-goods"], { topics: ["Stationery and paper goods"] });
  const plan = planTagMerge([a, b, c], { slug });
  assert.deepEqual(tagsOf(plan, c), ["topic:stationery", "topic:paper-goods"]);
});

test("folds one-off tags into broader shared tags and drops the rest", () => {
  const a = row(["topic:matchbook-covers"]);
  const b = row(["topic:matchbook-covers"]);
  const c = row(["topic:vintage-matchbook-covers", "topic:zzz-unique-thing", "format:poster"]);
  const d = row(["format:poster"]);
  const plan = planTagMerge([a, b, c, d], { slug });
  assert.deepEqual(tagsOf(plan, c), ["topic:matchbook-covers", "format:poster"]);
  const kept = planTagMerge([a, b, c, d], { slug, keepOneOffs: true });
  assert.deepEqual(tagsOf(kept, c), ["topic:matchbook-covers", "topic:zzz-unique-thing", "format:poster"]);
});

test("merges years into decades, never drops names, leaves the source group alone", () => {
  const a = row(["era:1953", "creator:paul-rand", "place:new-york", "source:example-com"], { periods: ["1953"] });
  const b = row(["era:1950s", "creator:paul-rand"]);
  const plan = planTagMerge([a, b], { slug });
  assert.deepEqual(tagsOf(plan, a), ["era:1950s", "creator:paul-rand", "place:new-york", "source:example-com"]);
  assert.equal(plan.updates.find((u) => u.row.id === a.id)?.next.periods[0], "1950s");
});

test("does not collapse detailed source or collection type values", () => {
  const a = row(["source-type:design-studio", "collection-type:studio-portfolio"], {
    sourceType: "Design studio",
    collectionType: "Studio portfolio",
  });
  const b = row(["source-type:creative-studio", "collection-type:production-portfolio"], {
    sourceType: "Creative studio",
    collectionType: "Production portfolio",
  });
  const plan = planTagMerge([a, b], { slug });
  assert.deepEqual(tagsOf(plan, a), a.tags);
  assert.deepEqual(tagsOf(plan, b), b.tags);
  assert.equal(plan.updates.some((update) => update.row.id === a.id || update.row.id === b.id), false);
  assert.ok(!plan.actions.some((action) => action.group === "source-type" || action.group === "collection-type"));
});

test("is stable when run twice", () => {
  const rows = [row(["topic:paper-goods"]), row(["topic:Paper-Goods"]), row(["topic:posters"]), row(["topic:poster"])];
  const first = planTagMerge(rows, { slug });
  const applied = rows.map((item) => first.updates.find((u) => u.row.id === item.id)?.next ?? item);
  assert.equal(planTagMerge(applied, { slug }).updates.length, 0);
});
