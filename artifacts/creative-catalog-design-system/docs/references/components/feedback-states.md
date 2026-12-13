---
name: Feedback and loading states
description: Skeleton, empty, error, pending, and success states for catalog flows.
---

- **Status / chunk:** implemented; chunk 4.
- **Source:** `artifacts/creative-catalog/src/pages/catalog.tsx:82-90, 188-203, 218-231`; `src/pages/contribute.tsx:81, 117-120`; `src/components/catalog-capture-dialog.tsx:195-209, 265-274`.
- **Implementation evidence:** Catalog results use image/text skeletons, clear empty collection and no-match states, retryable errors, and contribution links. Submissions expose pending button copy and a success status. Capture uses inline validation, status role, progress skeletons, and retry actions.
- **Dependencies / public API:** Semantic status/alert roles, Button, Skeleton-like blocks, and optional retry actions.
- **Representative use:** Catalog load, missing results, API error, adding a contribution, inspecting a link.
- **Chunk plan:** Completed after pilot approval; the story shows all named states, with status communicated in text and not color alone.
