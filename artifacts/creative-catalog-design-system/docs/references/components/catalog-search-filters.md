---
name: Catalog search and filters
description: Search field, category shelf rail, tag refinement, and result context.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/pages/catalog.tsx:181-217`; URL state helpers `:22-52`; category/tag empty and error states `:185-204`.
- **Implementation evidence:** Search and result count sit above the collection; a category rail selects a primary shelf; tag groups refine across shelves. Active categories get stronger type and rust underline; tag selections visibly toggle. The source labels tag logic as “match every selected tag.” Category and tag states are independently represented.
- **Dependencies / public API:** Text field, Button, Tags, native buttons, and a controlled search/category/tag state.
- **Representative use:** Main catalog discovery area.
- **Pilot fidelity:** Keep query, shelf, and tag choices visible; preserve search and category interaction; show clear result count and selected tag logic. The preview story uses a small local example set; it does not call catalog endpoints or change API behavior.
