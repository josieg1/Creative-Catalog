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

test("keeps descriptive sentences and abbreviations intact", () => {
  const text = "Swiss-style poster archive, approx. 300 items, e.g. Müller-Brockmann and Hofmann. The site also hosts interviews with printers.";
  const result = trimDescriptionFiller(text);
  assert.equal(result.changed, false);
  assert.equal(result.description, text);
  assert.equal(trimDescriptionFiller(null).description, null);
});
