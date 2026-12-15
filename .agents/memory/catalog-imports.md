---
name: Creative catalog imports
description: Importing public resource lists and Are.na channels into the creative catalog.
---

When importing Are.na or similar public channel lists from Markdown, leading `+`, `-`, or `*` can be consumed as Markdown syntax and leave a blank title. Treat the source channel metadata as authoritative for the title. Use opening content samples for contextual categories, topics, media, and thumbnails; keep a channel in `Compilations` only when its contents are genuinely mixed or the available evidence is weak.

**Why:** A bulk channel import exposed that Markdown parsing can silently strip punctuation-led titles, while broad fallback categories can hide useful subject differences.

**How to apply:** Validate every imported title against the canonical source, sample each channel's contents, and verify direct-link uniqueness, nonempty titles and tags, and thumbnail availability.

**Descriptions:** Josie does not want filler in descriptions. Describe what the archive or channel is about in a sentence or two, and nothing else. Do not list a channel's opening, early or sampled blocks ("Opening selections include…"), give block counts, restate the item's tags, formats, media or category ("The record includes subject tags for…"), add generic praise ("A useful reference for…"), or credit the contributor. Use content samples only to choose categories, tags and thumbnails, never as description text. `pnpm run descriptions:trim` removes these patterns from existing rows.

**Collection types:** Use only the shared vocabulary in `artifacts/api-server/src/lib/catalog-collection-types.ts` (Archive, Collection, Index, Directory, Gallery, Moodboard, Library, Publication, Portfolio, Tool, Shop). Never name a collection type after the shelf ("Posters collection") or add a qualifier ("Film archive", "Website gallery"), and don't copy it into Formats. `pnpm run collection-types:merge` folds existing rows into the vocabulary.
