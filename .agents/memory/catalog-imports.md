---
name: Creative catalog imports
description: Importing public resource lists and Are.na channels into the creative catalog.
---

When importing Are.na or similar public channel lists from Markdown, leading `+`, `-`, or `*` can be consumed as Markdown syntax and leave a blank title. Treat the source channel metadata as authoritative for the title. Use opening content samples for contextual categories, topics, media, and thumbnails; keep a channel in `Compilations` only when its contents are genuinely mixed or the available evidence is weak.

**Why:** A bulk channel import exposed that Markdown parsing can silently strip punctuation-led titles, while broad fallback categories can hide useful subject differences.

**How to apply:** Validate every imported title against the canonical source, sample each channel's contents, and verify direct-link uniqueness, nonempty titles and tags, and thumbnail availability.

**Descriptions:** Josie does not want filler in descriptions. Describe what the archive or channel is about in a sentence or two, and nothing else. Do not list a channel's opening, early or sampled blocks ("Opening selections include…"), give block counts, restate the item's tags, formats, media or category ("The record includes subject tags for…"), add generic praise ("A useful reference for…"), or credit the contributor. Use content samples only to choose categories, tags and thumbnails, never as description text. `pnpm run descriptions:trim` removes these patterns from existing rows.

**Tags:** Use the shared vocabulary in `artifacts/api-server/src/lib/catalog-vocabulary.ts`; canonicalize known synonyms before saving. Add every topic supported by the title, address, or reliable description/content evidence rather than imposing a fixed count. For Are.na channels, infer topics from the title and channel address, plus a description after removing opening-block/sample filler; if those do not support a subject, leave the topic list empty. Do not use the general `Compilations` shelf as a topic. Keep place and creator values as written, and flag near-duplicates for review instead of merging them. Keep `sourceType` and `collectionType` detailed; generate their tags from their exact facet values without collapsing them. Preview historical changes with `pnpm run catalog:retag`; the preview lists every row's tag and facet changes, including removed and split tags. This task does not apply those changes to a database.

**Shelves for Are.na channels:** Entries have a main shelf (`category`) and optional extra shelves (`extraCategories`). File each channel on the topical shelf its subject fits (animation, GIF, motion or kinetic channels → Motion Design; film → Moving Image; type → Typography, and so on), and add every other shelf it clearly fits as an extra. Use Moodboards/Directories or Compilations only when a channel has no subject. `pnpm run shelves:sort` does this for existing channels.
