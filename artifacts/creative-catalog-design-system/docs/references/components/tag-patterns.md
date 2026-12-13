---
name: Tags
description: Display, select, search, and add grouped metadata tags.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/components/catalog-tags.tsx:1-170`; styling `src/index.css:489-548, 558-563`.
- **Implementation evidence:** Tags use `group:value` values, display a humanized label, and use group-colored dots. Compact cards surface topic and medium tags first, then reveal remaining tags with an accessible count toggle. The picker groups suggestions, ranks by usage count, searches across groups, supports selected values and adding normalized custom values, and caps selections at twelve.
- **Representative use:** Resource cards (`pages/catalog.tsx:239-244`), resource detail tags (`pages/item.tsx:228`), catalog filters (`pages/catalog.tsx:197-204`), contribution (`pages/contribute.tsx:99-102`), and edit (`pages/item.tsx:252-255`).
- **Dependencies / public API:** React state and native buttons/inputs; Lucide `Check`, `Plus`, `X` in the source.
- **Pilot fidelity:** Preserve grouped tags, a compact featured view, accessible expansion/removal labels, and selected states. The story exercises both display and selection rather than importing the app's API client.
