---
name: Catalog shelves and shared tags plan
description: Outstanding work to run and build so the catalog has more topical shelves and a shared tag vocabulary. Read before changing shelves, tags, descriptions or imports.
---

# Catalog shelves and shared tags: what is left to do

*Written 15 Dec 2026. Everything listed under "Already in the code" is on `main`. Nothing below has been run against the development or production database yet.*

## Goal

Josie wants entries to relate to each other:

- **Shelves:** subjects the catalog holds in bulk get their own shelf. Are.na channels sit on the topical shelves that fit them, not only on Compilations or Moodboards/Directories.
- **Tags:** tags come from a short shared vocabulary, so filters connect entries. No one-off variants.
- **Descriptions:** say what a site or channel is about, with no filler.

## What the live site looks like now

Read from the public API on 14 Dec 2026.

- **Shelves:** 35 shelves in 6 groups, about 960 entries. Tools & Directories holds 412 of them; Compilations alone holds 202.
- **Are.na channels:** 51 of the first 60 Compilations entries are Are.na channels.
    - They all carry the same tags: `topic:visual-research`, `format:arena-channel`, `format:reference-collection`, `source:are-na`, `source-type:are-na-channel` and `collection-type:curated-channel`.
    - Nothing says what a channel is about.
    - Their descriptions follow the template "Curated by X. N blocks. Opening selections include …".
- **Other entries:** they have one-off tags such as `format:svg-generator-directory`, `format:3d-scan-archive` and `collection-type:curated-web-directory`.
- **Small or overlapping shelves:** Tools (51) and Creative Tools (88) overlap. Moodboards/Directories (2), Font Foundries (1) and Editorial & Print (2) are nearly empty.
- **Still to read:** only the first 60 Compilations entries were read in full. The other 142, and the other shelves, still need reading.

## Already in the code (needs running)

Run from the Shell against the development database. Every script previews by default; read the preview, then add `-- --apply`. Take a checkpoint or database backup first.

1. **Schema:** `pnpm --filter @workspace/db run push` adds `catalog_items.extra_categories`. An entry has a main shelf (`category`) plus optional extra shelves.
    - The API, the "Also on" picker in the forms, shelf counts and the production sync script already handle it.
    - Production needs the same column before `sync:catalog-production` will run.
2. **`pnpm run descriptions:trim`** cuts filler from descriptions: restated tags, generic praise, credits, link labels and "Opening selections" lists.
3. **`pnpm run tags:merge`** merges near-duplicate tags, splits compound tags into shared ones, and folds or drops one-off tags (`--keep-one-offs` keeps them).
4. **`pnpm run shelves:sort`** puts Are.na channels on every topical shelf that fits (`--keep-general`, `--all`).

## To build

1. **Read the full catalog.**
    - Fetch every entry from `/api/catalog/items` (page with `limit` and `offset`), plus `/api/catalog/tags`.
    - Count which subjects recur on Compilations and Moodboards/Directories, and which tags are used once.
2. **Add the new shelves** (after Josie approves; see Decisions).
    - Add each to `catalogShelfDefinitions` and its group in `catalogShelfGroupDefinitions` (`artifacts/api-server/src/lib/catalog-shelves.ts`).
    - Add match words for each in `shelfTerms` (`artifacts/api-server/src/lib/catalog-shelf-sort.ts`) so `shelves:sort` fills them.
    - Pair each new shelf with a pixel icon in `shelfIcons` (`artifacts/creative-catalog-design-system/src/components/ui/category-icon.tsx`); browse the library at `/design-system/#page=pixel-icon-library`.
    - Candidates so far, from the first 60 entries:

      | Proposed shelf | Group | Examples on the live site |
      | --- | --- | --- |
      | Logos & Identity | Design & Type | Logo: Wordmark, Logotypes, logo archive, Logos/Lockups/Marks, Brand: Identity System |
      | Layout & Grids | Design & Type | Layout Systema, grids + organizational systems, GRID, Layout |
      | Nature & Landscape | Culture & Everyday Life | FOLIAGE, fun nature / forest, fun places / landscape, Public Domain Clouds, alienNatura |
      | Bodies & Faces | Culture & Everyday Life | faces faces faces, embodiment, Sequences / Human Performance |
      | Art Direction | Design & Type | ART DIRECTION, direction |
      | 3D & Digital Assets | Screen & Motion | Three D Scans, CGAxis Free 3D Models |

    - Existing shelves should also take matching channels. Cinematography → Moving Image; Motion : Hand-made → Motion Design; Drawn → Illustration & Collage; SPACES and Environments → Architecture & Interiors; fffuel and everywhere.tools → Creative Tools.
3. **Create the shared vocabulary.** New file: `artifacts/api-server/src/lib/catalog-vocabulary.ts`. For each tag group it lists the shared values and their synonyms.

    | Tag group | Draft shared values |
    | --- | --- |
    | Topic (2–4 per entry) | logo, wordmark, layout, grid, colour, texture, nature, landscape, body, face, architecture, 3D, animation, typography, lettering, illustration, collage, photography, signage, packaging, data visualisation, interface, web design, generative, pixel art, ASCII, risograph, plus the shelf subjects |
    | Format | archive, directory, generator, tool, Are.na channel, gallery, asset library, blog, magazine, shop, studio site, scans |
    | Medium | print, digital, film & video, 3D, photography, illustration, textile, sound |
    | Era | decades; single years fold into their decade |
    | Place, Creator | kept as written; near-duplicates merged, never dropped |
    | Source type, Collection type | short shared set (only if Josie agrees; see Decisions) |

4. **Add a `catalog:retag` script.** New file: `artifacts/api-server/src/scripts/retag-catalog.ts`, with a root script `catalog:retag`. Preview by default; `--apply` saves.
    - Map each entry's existing tags onto the vocabulary. For example `format:svg-generator-directory` becomes `format:generator` and `format:directory`.
    - Give Are.na channels topic tags from their title and channel address. For example "Logo: Wordmark" becomes `topic:logo` and `topic:wordmark`.
    - Update the facet columns (`topics`, `formats`, …) in step with `tags`.
    - Add tests beside the library file, like the other scripts.
5. **Extend `descriptions:trim`** (`artifacts/api-server/src/lib/catalog-descriptions.ts`) to cut "Curated by …" sentences and block counts such as "2.3k blocks."
6. **Order to run everything:**
    1. `db push`
    2. `descriptions:trim`
    3. `catalog:retag`
    4. `tags:merge`
    5. `shelves:sort`

    Then spot-check shelves in the app, and publish to production through the guarded `sync:catalog-production`.
7. **Keep imports in line.** Update `catalog-imports.md` so new entries use the new shelves and the vocabulary.

## Decisions needed from Josie before building

1. **New shelves:** approve, rename or drop the six proposed shelves.
2. **Tools vs Creative Tools:** merge them into one shelf?
3. **Compilations:** keep it as the shelf for mixed inspiration, merge it into Moodboards/Directories, or rename it?
4. **General shelves as extras:** once an Are.na channel has a topical main shelf, should it also stay on Moodboards/Directories as an extra (`shelves:sort -- --keep-general`)?
5. **Source type and collection type:** reduce them to a short shared set, or leave them?
    - Note: an earlier attempt to collapse collection types was reverted at Josie's request, because it wasn't what she meant. Ask before touching them.
6. **Tag count:** how many topic tags per entry? The proposal is 2–4.

## Constraints

- **Preview first:** every data change previews by default and needs `--apply`. Run it on the development database before production.
- **No filler descriptions:** no "Curated by", block counts, "Opening selections", restated tags or generic praise.
- **No deletions:** never delete entries. Tags dropped by `tags:merge` must appear in its preview.
- **Design rules:** the UI follows the design system's ASCII interaction rules. See `artifacts/creative-catalog-design-system/docs/AGENTS.md`, Interaction section.
