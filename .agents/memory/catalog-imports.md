---
name: Creative catalog imports
description: Importing public resource lists and Are.na channels into the creative catalog.
---

When importing Are.na or similar public channel lists from Markdown, leading `+`, `-`, or `*` can be consumed as Markdown syntax and leave a blank title. Treat the source channel metadata as authoritative for the title. Use opening content samples for contextual categories, topics, media, and thumbnails; keep a channel in `Compilations` only when its contents are genuinely mixed or the available evidence is weak.

**Why:** A bulk channel import exposed that Markdown parsing can silently strip punctuation-led titles, while broad fallback categories can hide useful subject differences.

**How to apply:** Validate every imported title against the canonical source, sample each channel's contents, and verify direct-link uniqueness, nonempty titles and tags, and thumbnail availability.
