---
name: Catalog search and filters
description: Search field, category shelf rail, tag refinement, and result context.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/pages/catalog.tsx:181-217`; URL state helpers `:22-52`; category/tag empty and error states `:185-204`.
- **Implementation evidence:** Search and result count sit above the collection. The filter rail uses a compact mono toolbar and Categories/Tags property-sheet group boxes. Category and tag rows use dotted horizontal dividers and square reverse-video selections, never a colored underline or rounded highlight. Expanded app shelf groups indent their labels without a left vertical rule.
- **Applied filters:** Keep “Active filters” as the accessible name, without a visible ACTIVE prefix. Each chip removes only its own search, category, or tag filter; there is no Clear all control. On desktop, chips share the Grid/List control row; on mobile, they stay in a compact strip below the controls.
- **Responsive layout:** Keep the Images/Grid/List choice group intact on one row, moving the whole group when needed. The app rail remembers a 240–480px width in 8px steps (304px default); its desktop separator supports pointer and keyboard resizing, with no resize handle in the mobile drawer.
- **Dependencies / public API:** Text field, Button, Tags, native buttons, and a controlled search/category/tag state.
- **Representative use:** Main catalog discovery area.
- **Pilot fidelity:** Keep query, shelf, and tag choices visible; preserve search and category interaction; show clear result count and selected tag logic. The preview story uses a small local example set; it does not call catalog endpoints or change API behavior.
