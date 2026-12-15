import assert from "node:assert/strict";
import test from "node:test";
import { trimDescriptionFiller } from "./catalog-descriptions";

test("cuts sentences that restate the record's tags", () => {
  const result = trimDescriptionFiller(
    "Vintage matchbook covers from the 1950s. The record includes subject tags for stationery and paper goods, formats such as print ephemera and stationery, and media including Photography.",
  );
  assert.equal(result.description, "Vintage matchbook covers from the 1950s.");
  assert.equal(result.removed.length, 1);
});

test("cuts generic praise, filing notes, credits and trailing padding clauses", () => {
  assert.equal(trimDescriptionFiller("Scans of Soviet space posters. It is a useful reference for designers. This entry is filed under Posters.").description, "Scans of Soviet space posters.");
  assert.equal(trimDescriptionFiller("Hand-lettered shop signs across Lisbon, making it a great resource for type lovers. Contributed by Josie.").description, "Hand-lettered shop signs across Lisbon.");
});

test("clears descriptions that are only filler", () => {
  assert.equal(trimDescriptionFiller("View Projects").description, null);
  assert.equal(trimDescriptionFiller("Visit Website").description, null);
});

test("keeps curation credits and block counts while removing opening selections", () => {
  const result = trimDescriptionFiller(
    "Curated by Chase Body. 339 blocks. Opening selections include polymono grip sensor; (32) Pinterest; 9eea62185742751.6568c241d2460.png (2800×1575).",
  );
  assert.equal(result.description, "Curated by Chase Body. 339 blocks.");
  assert.deepEqual(result.removed.map(({ reason }) => reason), ["channel sample"]);
  assert.deepEqual(result.reviewReasons, []);
});

test("keeps trailing curation and block-count clauses while trimming contributor credits", () => {
  const result = trimDescriptionFiller(
    "A channel of hand-painted transit signs, with 2.3k blocks, curated by Josie. Contributed by Josie.",
  );
  assert.equal(result.description, "A channel of hand-painted transit signs, with 2.3k blocks, curated by Josie.");
  assert.equal(result.removed.length, 1);
});

test("keeps mixed block-count sentences untouched without flagging them", () => {
  const text = "This channel has 2.3k blocks and documents independent type foundries.";
  const result = trimDescriptionFiller(text);
  assert.equal(result.description, text);
  assert.equal(result.changed, false);
  assert.deepEqual(result.reviewReasons, []);
});

test("keeps sentence-like text at the end of an opening-item list for manual review", () => {
  const text =
    "Opening selections include tumblr_oq7lv6za5g1t5dwujo1_500.gifv; Taken with Jake Dow-Smith's Soft Camera; Alice Isaac creates animated collages showcasing this year’s shortlisted artists.";
  const result = trimDescriptionFiller(text);
  assert.equal(result.description, text);
  assert.equal(result.changed, false);
  assert.ok(result.reviewReasons.some((reason) => reason.startsWith("Ambiguous:")));
});

test("flags descriptions emptied by filler removal and generic remnants", () => {
  const empty = trimDescriptionFiller("View Projects");
  assert.equal(empty.description, null);
  assert.ok(empty.reviewReasons.some((reason) => reason.startsWith("No descriptive text remains")));

  const remnant = trimDescriptionFiller("A channel. Opening selections include poster scans.");
  assert.equal(remnant.description, "A channel.");
  assert.ok(remnant.reviewReasons.some((reason) => reason.startsWith("Ambiguous:")));
});

test("keeps descriptive sentences and abbreviations intact", () => {
  const text = "Swiss-style poster archive, approx. 300 items, e.g. Müller-Brockmann and Hofmann. The site also hosts interviews with printers.";
  const result = trimDescriptionFiller(text);
  assert.equal(result.changed, false);
  assert.equal(result.description, text);
  assert.equal(trimDescriptionFiller(null).description, null);
});

test("keeps useful descriptions that explain supported file formats", () => {
  const text =
    "Converts images to thresholded black and white without grayscale, supporting common image formats such as JPG, PNG, and GIF.";
  const result = trimDescriptionFiller(text);
  assert.equal(result.changed, false);
  assert.equal(result.description, text);
});

test("keeps complete descriptions beginning with With or As without a mid-thought warning", () => {
  const descriptions = [
    "With more than 200 digitized posters, this archive documents independent graphic design from the 1960s onward.",
    "As a public collection of botanical illustrations, the site records the plants and artists represented in each volume.",
  ];

  for (const text of descriptions) {
    const result = trimDescriptionFiller(text);
    assert.equal(result.description, text);
    assert.equal(result.changed, false);
    assert.ok(
      !result.reviewReasons.some((reason) => reason.includes("starts mid-thought")),
      `unexpected mid-thought warning for: ${text}`,
    );
  }
});

test("flags unfinished descriptions beginning with With or As for manual review", () => {
  for (const text of ["With more than 200 digitized posters.", "As a public collection of botanical illustrations."]) {
    const result = trimDescriptionFiller(text);
    assert.equal(result.description, text);
    assert.ok(result.reviewReasons.some((reason) => reason.includes("starts mid-thought")));
  }
});

test("cuts Are.na channel samples, as sentences or trailing clauses", () => {
  assert.equal(
    trimDescriptionFiller("A channel of hand-painted shop signs. Opening selections include a Lisbon bakery sign, a 1970s pharmacy cross and a neon barber pole.").description,
    "A channel of hand-painted shop signs.",
  );
  assert.equal(trimDescriptionFiller("Risograph zines and flyers. The channel opens with a Tokyo gig poster. Early blocks include scans from Riso Club.").description, "Risograph zines and flyers.");
  assert.equal(trimDescriptionFiller("Mid-century airline ephemera, with opening selections including KLM menus and Pan Am stickers.").description, "Mid-century airline ephemera.");
  assert.equal(trimDescriptionFiller("Opening selections: a KLM menu, a Pan Am sticker.").description, null);
});

test("keeps a sample sentence with c. year notation together for safe removal", () => {
  const result = trimDescriptionFiller(
    "A channel of historical patterns. Opening selections include 165762_couv.jpg; Weaving Pattern Manuscript c. 1800; Muck Floral - Fonts In Use.",
  );
  assert.equal(result.description, "A channel of historical patterns.");
  assert.deepEqual(result.reviewReasons, []);
});

test("checks what is left after a padding clause is trimmed", () => {
  assert.equal(trimDescriptionFiller("Poster scans. The record includes tags for posters, making it a useful reference.").description, "Poster scans.");
});
