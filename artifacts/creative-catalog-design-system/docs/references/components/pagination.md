---
name: Pagination
description: Previous/next controls with disabled boundaries and live page context.
---

- **Status / chunk:** implemented; chunk 4.
- **Source:** `artifacts/creative-catalog/src/pages/catalog.tsx:250-260`; CSS `src/index.css:420-423`.
- **Implementation evidence:** A centered navigation landmark pairs secondary buttons with a concise mono page label. Previous/next actions become disabled at their respective boundaries; focus has a visible rust outline.
- **Dependencies / public API:** Button and native `<nav aria-label="Catalog pages">`.
- **Representative use:** Catalog results after page one or when a next page exists.
- **Chunk plan:** Completed after pilot approval.
