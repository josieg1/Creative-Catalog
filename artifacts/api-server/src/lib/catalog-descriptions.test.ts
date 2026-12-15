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

test("cuts Are.na channel samples, as sentences or trailing clauses", () => {
  assert.equal(
    trimDescriptionFiller("A channel of hand-painted shop signs. Opening selections include a Lisbon bakery sign, a 1970s pharmacy cross and a neon barber pole.").description,
    "A channel of hand-painted shop signs.",
  );
  assert.equal(trimDescriptionFiller("Risograph zines and flyers. The channel opens with a Tokyo gig poster. Early blocks include scans from Riso Club.").description, "Risograph zines and flyers.");
  assert.equal(trimDescriptionFiller("Mid-century airline ephemera, with opening selections including KLM menus and Pan Am stickers.").description, "Mid-century airline ephemera.");
  assert.equal(trimDescriptionFiller("Opening selections: a KLM menu, a Pan Am sticker.").description, null);
});

test("checks what is left after a padding clause is trimmed", () => {
  assert.equal(trimDescriptionFiller("Poster scans. The record includes tags for posters, making it a useful reference.").description, "Poster scans.");
});
