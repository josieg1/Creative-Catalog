---
name: Structured metadata editor
description: Progressive-disclosure editor for detailed catalog facets.
---

- **Status / chunk:** implemented; chunk 3.
- **Source:** `artifacts/creative-catalog/src/components/catalog-facet-editor.tsx:1-145`; `src/pages/item.tsx:257-263`.
- **Implementation evidence:** A native disclosure summary reports the number of populated groups. Inside, comma-separated topics, mediums, formats, periods, places, and creators sit alongside date bounds and source/collection types. Edit mode can expose a metadata-refresh action and pending state.
- **Dependencies / public API:** Text field, Button, native `<details>`, optional refresh callback. The source type is derived from the app API; the package version will use a local shape.
- **Representative use:** Expanded during link capture; optional section on resource edit.
- **Chunk plan:** Completed after pilot approval; preserves disclosure and filled-group counts, with accessible labels for year inputs.
