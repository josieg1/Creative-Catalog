---
name: Resource editing form
description: Inline edit state for changing resource details and metadata.
---

- **Status / chunk:** implemented; chunk 3.
- **Source:** `artifacts/creative-catalog/src/pages/item.tsx:246-321`.
- **Implementation evidence:** Editing is an inline form beneath the detail facts. It reuses title, URL, category, tag, facet, image, description, and contributor fields; shows validation and save feedback; and provides a reviewed metadata preview with apply/discard actions.
- **Dependencies / public API:** Text field, Tags, Structured metadata editor, Button, and inline status feedback. Persistence/mutation hooks remain app-owned.
- **Representative use:** Item detail “Edit entry”.
- **Chunk plan:** Completed after metadata facets; illustrates review-before-apply and save-pending states.
