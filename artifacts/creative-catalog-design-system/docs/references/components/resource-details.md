---
name: Resource details
description: Full resource view with image, summary, tags, structured facts, and actions.
---

- **Status / chunk:** implemented; chunk 2.
- **Source:** `artifacts/creative-catalog/src/pages/item.tsx:213-245`; detail styles `src/index.css:457-470, 551-557`.
- **Implementation evidence:** A back link precedes a responsive two-column composition. The large art panel pairs with a category/index eyebrow, large serif title, readable serif description, tags, structured facet definition list, source/edit/remove actions, and contributor/date/original-link facts.
- **Dependencies / public API:** Tags, Buttons, semantic definition lists, and an item presentation model.
- **Representative use:** `/items/:id`.
- **Chunk plan:** Completed after pilot approval; the story includes both the detail view and its inline edit handoff.
