---
name: Catalog shelves and shared tags plan
description: Current decisions and rollout status for development cleanup and the guarded production catalog sync.
---

# Catalog shelves and shared tags: rollout status

*Updated 15 Dec 2026. The schema, description cleanup, and shelf changes are in the reviewed 962-row dataset in both environments. The approved vocabulary retag was applied to development only; production was not changed by that step and may lag the latest development tag values.*

## Goal

Josie wants entries to relate to each other:

- **Shelves:** subjects the catalog holds in bulk get their own shelf. Are.na channels sit on the topical shelves that fit them, not only on Compilations or Moodboards/Directories.
- **Tags:** tags come from a short shared vocabulary, so filters connect entries. No one-off variants.
- **Descriptions:** say what a site or channel is about, with no filler.

## Baseline before the development cleanup

Read from the public API on 14 Dec 2026.

- **Shelves:** 35 shelves in 6 groups, about 960 entries. Tools & Directories holds 412 of them; Compilations alone holds 202.
- **Are.na channels:** 51 of the first 60 Compilations entries are Are.na channels.
    - They all carry the same tags: `topic:visual-research`, `format:arena-channel`, `format:reference-collection`, `source:are-na`, `source-type:are-na-channel` and `collection-type:curated-channel`.
    - Nothing says what a channel is about.
    - Their descriptions follow the template "Curated by X. N blocks. Opening selections include …".
- **Other entries:** they have one-off tags such as `format:svg-generator-directory`, `format:3d-scan-archive` and `collection-type:curated-web-directory`.
- **Small or overlapping shelves:** Tools (51) and Creative Tools (88) overlap. Moodboards/Directories (2), Font Foundries (1) and Editorial & Print (2) are nearly empty.
- **Still to read:** only the first 60 Compilations entries were read in full. The other 142, and the other shelves, still need reading.

## Applied to development

The development schema and approved data steps were applied from the Shell after preview and a verified database-table dump.

1. **Schema:** `catalog_items.extra_categories` and its GIN index are present in development. An entry has a main shelf (`category`) plus optional extra shelves.
    - The API, the "Also on" picker in the forms, shelf counts and the production sync script already handle it.
    - Production received the same column through Publish before the guarded row sync.
2. **Descriptions:** safe filler was trimmed. Rows that would become empty or were ambiguous stayed unchanged for review.
3. **Tags:** shared tags and facet columns now agree. Detailed source/collection types and place/creator values were preserved; near-duplicates and unmapped values remain visible for review.
4. **Shelves:** Are.na channels now use matching topical shelves, with their general shelf kept as an extra when applicable.
5. **Legacy tag merge:** do not run `pnpm run tags:merge` as part of this rollout. It folds one-off topics and creator variants against the recorded tag policy.
6. **Reviewed vocabulary retag:** the complete 160-row development preview was reviewed and applied on 15 Dec 2026. The follow-up preview had no proposed changes, and topic, medium, and format tags matched their facet values across all 962 development rows. This step did not write to production.

## Production rollout

- The guarded production sync replaced its previous 961 catalog rows with the 962 reviewed development rows after separate approval and recovery confirmation.
- Before the vocabulary retag above, development and production both had 962 unique catalog rows and the production API returned the reviewed shelf counts, tags, and descriptions. The later development-only retag may leave production's tags behind; do not treat production as updated by that task.

## Remaining catalog review

- Review preserved unmapped tag values and creator/place near-duplicates before making any further vocabulary changes.
- Review descriptions left flagged rather than clearing or changing them automatically.
- Keep future imports aligned with the approved shelf and tag vocabulary.
- Pair any new shelf with a pixel icon in `shelfIcons` (`artifacts/creative-catalog-design-system/src/components/ui/category-icon.tsx`); browse the library at `/design-system/#page=pixel-icon-library`.

## Decisions recorded

- Add Logos & Identity, Layout & Grids, Nature & Landscape, Bodies & Faces, Art Direction, Digital Assets, and 3D Assets as separate shelves.
- Merge Creative Tools into Tools while preserving old shelf links.
- Keep Compilations and Moodboards/Directories separate.
- Keep the general shelf as an extra when an Are.na channel gets a topical main shelf.
- Add every topic supported by the entry's title, address, or reliable description/content evidence; do not enforce a fixed topic count.
- Keep source-type and collection-type values detailed. Do not merge or drop them.
- Preserve place and creator values as written; flag near-duplicates for review.

## Constraints

- **Preview first:** every data change previews by default and needs `--apply`. Run it on the development database before production.
- **No filler descriptions:** no "Curated by", block counts, "Opening selections", restated tags or generic praise.
- **No deletions:** never delete entries. Any tag removed or split must appear in the preview.
- **Design rules:** the UI follows the design system's ASCII interaction rules. See `artifacts/creative-catalog-design-system/docs/AGENTS.md`, Interaction section.
