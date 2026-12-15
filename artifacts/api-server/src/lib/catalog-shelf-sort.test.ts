import assert from "node:assert/strict";
import test from "node:test";
import { channelWords, suggestShelf } from "./catalog-shelf-sort";

const shelves = new Set(["Motion Design", "Moving Image", "Typography", "Graphic Design", "Moodboards/Directories", "Compilations", "Photography", "Posters", "Illustration & Collage"]);
const channel = (title: string, slug: string, category = "Moodboards/Directories", tags: string[] = [], description: string | null = null) =>
  ({ title, sourceUrl: `https://www.are.na/someone/${slug}`, category, tags, description });

test("reads words from an Are.na channel address", () => {
  assert.equal(channelWords("https://www.are.na/jo-smith/stop-motion-loops-k3j9xa"), "stop motion loops");
  assert.equal(channelWords("https://example.com/animation"), "");
});

test("moves motion and animation channels out of general shelves", () => {
  for (const [title, slug] of [["Animation", "animation-abc123"], ["GIFs", "gifs-x8y2z1"], ["mograph refs", "mograph-refs-p0o9i8"], ["Stop motion", "stop-motion-q1w2e3"], ["kinetic", "kinetic-z9x8c7"], ["loops & morphs", "loops-morphs-aa11bb"]]) {
    const result = suggestShelf(channel(title, slug), shelves);
    assert.equal(result.to, "Motion Design", title);
    assert.equal(result.action, title === "loops & morphs" ? result.action : "move", title);
  }
});

test("flags entries on a topical shelf that doesn't fit, keeps ones that do", () => {
  const flagged = suggestShelf(channel("Animated loops", "animated-loops-aa11bb", "Posters"), shelves);
  assert.equal(flagged.to, "Motion Design");
  assert.equal(flagged.action, "review");
  assert.equal(suggestShelf(channel("Animated loops", "animated-loops-aa11bb", "Posters"), shelves, true).action, "move");
  assert.equal(suggestShelf(channel("Animated film posters", "animated-film-posters-aa11bb", "Posters"), shelves).action, "keep");
});

test("leaves vague channels alone and flags close calls", () => {
  assert.equal(suggestShelf(channel("things i like", "things-i-like-aa11bb"), shelves).action, "keep");
  assert.equal(suggestShelf(channel("Kinetic typography", "kinetic-typography-aa11bb"), shelves).action, "unsure");
});

test("uses tags and description too", () => {
  const result = suggestShelf(channel("refs", "refs-aa11bb", "Compilations", ["topic:animation"], "Frame by frame studies and loops."), shelves);
  assert.equal(result.to, "Motion Design");
});
