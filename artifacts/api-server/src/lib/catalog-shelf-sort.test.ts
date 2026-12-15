import assert from "node:assert/strict";
import test from "node:test";
import { channelWords, planShelves } from "./catalog-shelf-sort";

const shelves = new Set([
  "Motion Design", "Moving Image", "Typography", "Graphic Design", "Moodboards/Directories", "Compilations",
  "Photography", "Posters", "Illustration & Collage", "Logos & Identity", "Layout & Grids",
  "Nature & Landscape", "Bodies & Faces", "Art Direction", "Digital Assets", "3D Assets", "Tools",
]);
const channel = (title: string, slug: string, category = "Moodboards/Directories", tags: string[] = [], description: string | null = null, extraCategories: string[] = []) =>
  ({ title, sourceUrl: `https://www.are.na/someone/${slug}`, category, extraCategories, tags, description });

test("reads words from an Are.na channel address", () => {
  assert.equal(channelWords("https://www.are.na/jo-smith/stop-motion-loops-k3j9xa"), "stop motion loops");
  assert.equal(channelWords("https://example.com/animation"), "");
});

test("gives motion and animation channels on general shelves Motion Design as their main shelf", () => {
  for (const [title, slug] of [["Animation", "animation-abc123"], ["GIFs", "gifs-x8y2z1"], ["mograph refs", "mograph-refs-p0o9i8"], ["Stop motion", "stop-motion-q1w2e3"], ["kinetic", "kinetic-z9x8c7"]]) {
    const plan = planShelves(channel(title, slug), shelves);
    assert.equal(plan.main, "Motion Design", title);
    assert.deepEqual(plan.add, ["Moodboards/Directories"], title);
  }
});

test("a channel that fits two subjects goes on both shelves", () => {
  const plan = planShelves(channel("Kinetic typography", "kinetic-typography-aa11bb"), shelves);
  assert.ok(plan.main === "Motion Design" || plan.main === "Typography");
  assert.deepEqual([plan.main, ...plan.add].sort(), ["Moodboards/Directories", "Motion Design", "Typography"]);
});

test("recognizes the approved subject shelves without broad substring matches", () => {
  assert.equal(planShelves(channel("Logo: Wordmark", "logo-wordmark-aa11bb"), shelves).main, "Logos & Identity");
  assert.equal(planShelves(channel("Grids and layouts", "grids-layouts-aa11bb"), shelves).main, "Layout & Grids");
  assert.equal(planShelves(channel("FOLIAGE", "foliage-aa11bb"), shelves).main, "Nature & Landscape");
  assert.equal(planShelves(channel("faces faces faces", "faces-faces-faces-aa11bb"), shelves).main, "Bodies & Faces");
  assert.equal(planShelves(channel("ART DIRECTION", "art-direction-aa11bb"), shelves).main, "Art Direction");
  assert.equal(planShelves(channel("Three D Scans", "three-d-scans-aa11bb"), shelves).main, "3D Assets");
  assert.equal(planShelves(channel("Asset Library", "asset-library-aa11bb"), shelves).main, "Digital Assets");
  assert.equal(planShelves(channel("grids + organizational systems", "grids-organizational-systems-aa11bb"), shelves).main, "Layout & Grids");
  assert.deepEqual(planShelves(channel("Interface references", "interface-references-aa11bb"), shelves).scores
    .filter(({ shelf }) => shelf === "Bodies & Faces" || shelf === "Nature & Landscape"), []);
});

test("treats Creative Tools as the same shelf as Tools", () => {
  const plan = planShelves(channel("Design tool index", "design-tool-index-aa11bb", "Creative Tools"), shelves);
  assert.equal(plan.add.includes("Tools"), false);
});

test("entries on a topical shelf keep it and gain the shelves that fit", () => {
  const plan = planShelves(channel("Animated posters", "animated-posters-aa11bb", "Posters"), shelves);
  assert.equal(plan.main, null);
  assert.deepEqual(plan.add, ["Motion Design"]);
  const already = planShelves(channel("Animated posters", "animated-posters-aa11bb", "Posters", [], null, ["Motion Design"]), shelves);
  assert.deepEqual(already.add, []);
});

test("keeps the general shelf on as an extra by default", () => {
  const plan = planShelves(channel("Animation", "animation-abc123"), shelves);
  assert.equal(plan.main, "Motion Design");
  assert.deepEqual(plan.add, ["Moodboards/Directories"]);
});

test("can explicitly drop a general shelf when requested", () => {
  const plan = planShelves(channel("Animation", "animation-abc123"), shelves, false);
  assert.equal(plan.main, "Motion Design");
  assert.deepEqual(plan.add, []);
});

test("leaves vague channels alone and uses tags and description", () => {
  assert.deepEqual(planShelves(channel("things i like", "things-i-like-aa11bb"), shelves), { main: null, add: [], scores: [] });
  assert.equal(planShelves(channel("refs", "refs-aa11bb", "Compilations", ["topic:animation"], "Frame by frame studies and loops."), shelves).main, "Motion Design");
});
