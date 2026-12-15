---
name: Creative catalog imports
description: Importing public resource lists and Are.na channels into the creative catalog.
---

When importing Are.na or similar public channel lists from Markdown, leading `+`, `-`, or `*` can be consumed as Markdown syntax and leave a blank title. Treat the source channel metadata as authoritative for the title. Use opening content samples for contextual categories, topics, media, and thumbnails; keep a channel in `Compilations` only when its contents are genuinely mixed or the available evidence is weak.

**Why:** A bulk channel import exposed that Markdown parsing can silently strip punctuation-led titles, while broad fallback categories can hide useful subject differences.

**How to apply:** Validate every imported title against the canonical source, sample each channel's contents, and verify direct-link uniqueness, nonempty titles and tags, and thumbnail availability.

**Descriptions:** Josie does not want filler in descriptions. Describe what the archive or channel is about in a sentence or two, and nothing else. Do not list a channel's opening, early or sampled blocks ("Opening selections include…"), give block counts, restate the item's tags, formats, media or category ("The record includes subject tags for…"), add generic praise ("A useful reference for…"), or credit the contributor. Use content samples only to choose categories, tags and thumbnails, never as description text. `pnpm run descriptions:trim` removes these patterns from existing rows.

**Tags:** Before tagging an entry, check the tags already in use (`GET /api/catalog/tags`) and reuse an existing tag whenever one fits, instead of writing a new variant (plural, different word order, compound like "stationery and paper goods", or a narrower phrase used once). Josie wants tags shared across entries so they connect. `pnpm run tags:merge` merges near-duplicates and folds one-off tags in existing rows.

**Shelves for Are.na channels:** Entries have a main shelf (`category`) and optional extra shelves (`extraCategories`). File each channel on the topical shelf its subject fits (animation, GIF, motion or kinetic channels → Motion Design; film → Moving Image; type → Typography, and so on), and add every other shelf it clearly fits as an extra. Use Moodboards/Directories or Compilations only when a channel has no subject. `pnpm run shelves:sort` does this for existing channels.
