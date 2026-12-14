import assert from "node:assert/strict";
import { describe, test } from "node:test";
import seedItems from "./catalog-ksawery-komputery-seed.json";

function normalizeUrl(sourceUrl: string): string {
  const url = new URL(sourceUrl);
  const host = url.host.toLowerCase().replace(/^www\./, "");
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${host}${pathname}${url.search}${url.hash}`;
}

describe("Ksawery Komputery catalog snapshot", () => {
  test("contains eight homepage sections and 57 individual project pages", () => {
    const homepageSections = new Map([
      ["Light Installations", "https://ksawerykomputery.com/light-installations"],
      ["Live Visuals & Stage Design", "https://ksawerykomputery.com/live-visuals-and-stage-design"],
      ["Exhibitions", "https://ksawerykomputery.com/exhibitions"],
      ["Collectible Artworks", "https://ksawerykomputery.com/collectible-artworks"],
      ["Motion Design", "https://ksawerykomputery.com/motion-design"],
      ["Holotrigger", "https://holotrigger.com"],
      ["Generative Tools", "https://ksawerykomputery.com/tools"],
      ["AVX Festival", "https://avx.ksawerykomputery.com/"],
    ]);

    for (const [title, sourceUrl] of homepageSections) {
      assert.ok(seedItems.some((item) => (
        item.title === title && normalizeUrl(item.sourceUrl) === normalizeUrl(sourceUrl)
      )), `Missing homepage section: ${title}`);
    }

    const projectItems = seedItems.filter((item) => (
      new URL(item.sourceUrl).pathname.match(
        /^\/(?:light-installations|live-visuals-and-stage-design|exhibitions|collectible-artworks|motion-design|tools)\/.+/,
      )
    ));
    assert.equal(projectItems.length, 57);
  });

  test("places the 12 canonical tool URLs on Creative Tools without duplicate pages", () => {
    const expectedTools = [
      ["Gradient Map", "https://gradientmap.ksawerykomputery.pl"],
      ["Dithering", "https://dithering.ksawerykomputery.pl"],
      ["LAB", "https://lab.ksawerykomputery.pl"],
      ["video2midi", "https://video2midi.ksawerykomputery.pl"],
      ["Text", "https://text.ksawerykomputery.pl"],
      ["Shapes", "https://shapes.ksawerykomputery.pl"],
      ["Pixel Flow", "https://pixelflow.ksawerykomputery.pl"],
      ["Cellular Automata (JS)", "https://ca.ksawerykomputery.pl"],
      ["srt2video", "https://srt.ksawerykomputery.pl"],
      ["Pixelator", "https://ksawerykomputery.com/tools/pixelator"],
      ["Flipdigits Player", "https://ksawerykomputery.com/tools/flipdigits-player"],
      ["Cellular Automata (PDE)", "https://ksawerykomputery.com/tools/ca-generator"],
    ] as const;

    for (const [title, sourceUrl] of expectedTools) {
      const matches = seedItems.filter((item) => normalizeUrl(item.sourceUrl) === normalizeUrl(sourceUrl));
      assert.equal(matches.length, 1, `Expected one entry for ${title}`);
      assert.equal(matches[0].title, title);
      assert.equal(matches[0].category, "Creative Tools");
    }

    assert.equal(seedItems.length, 74);
    assert.equal(new Set(seedItems.map((item) => normalizeUrl(item.sourceUrl))).size, seedItems.length);
  });

  test("keeps titles and destinations usable and includes available images", () => {
    for (const item of seedItems) {
      assert.ok(item.title.trim(), `Empty title for ${item.sourceUrl}`);
      assert.equal(new URL(item.sourceUrl).protocol, "https:");
    }
    assert.ok(seedItems.filter((item) => item.imageUrl).length >= 60);
    assert.ok(seedItems.every((item) => item.description?.trim()));
  });
});
