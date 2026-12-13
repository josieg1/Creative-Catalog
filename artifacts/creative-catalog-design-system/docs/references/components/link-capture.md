---
name: Link capture and review
description: Modal flow that inspects a public link, lets a contributor review suggestions, then saves.
---

- **Status / chunk:** implemented; chunk 3.
- **Source:** `artifacts/creative-catalog/src/components/catalog-capture-dialog.tsx:164-279`.
- **Implementation evidence:** The closed overlay opens to a URL field and inspect action. Pending, invalid URL, and inspection-failure states are explicit. On success, the contributor reviews suggested metadata and image, can edit fields/tags/facets, can go back to another URL, and confirms before saving.
- **Dependencies / public API:** Dialog, Text field, Tags, Structured metadata editor, Button, loading/error/success states. The application API hooks are not package dependencies.
- **Representative use:** Header action “Add to the shelves”.
- **Chunk plan:** Completed after Dialog and metadata facets; the story demonstrates the flow locally without real network requests.
