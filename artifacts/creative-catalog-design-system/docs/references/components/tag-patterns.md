---
name: Tags
description: Display, select, search, and add grouped metadata tags.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/components/catalog-tags.tsx:1-170`; styling `src/index.css:489-548, 558-563`.
- **Implementation evidence:** Tags use `group:value` values and display as square paper index labels with a 1px hairline border. An uppercase mono group prefix and a humanized value share two cells separated by a dotted vertical rule. Do not use colored dots or flat gray pill fills. Compact cards surface topic and medium tags first, then reveal remaining tags with an accessible count toggle. The picker groups suggestions, ranks by usage count, searches across groups, supports selected values and normalized custom values, and caps selections at twelve.
- **Representative use:** Resource cards (`pages/catalog.tsx:239-244`), resource detail tags (`pages/item.tsx:228`), catalog filters (`pages/catalog.tsx:197-204`), contribution (`pages/contribute.tsx:99-102`), and edit (`pages/item.tsx:252-255`).
- **Dependencies / public API:** React state, native buttons/inputs, and design-system PixelIcon controls. Filter groups use dotted horizontal dividers and stationary reverse-video selections.
- **Pilot fidelity:** Preserve grouped tags, a compact featured view, accessible expansion/removal labels, and selected states. The story exercises both display and selection rather than importing the app's API client.
