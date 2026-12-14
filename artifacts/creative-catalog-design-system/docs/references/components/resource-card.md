---
name: Image-led resource card
description: Collection result with a dominant cover, title, tags, attribution, and source link.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/pages/catalog.tsx:54-79, 234-245`; styling `src/index.css:424-443`.
- **Implementation evidence:** The image/cover dominates the card; a category label overlays the cover. A deterministic tone and typographic fallback cover are used when no image exists. Below the image are a bold Red Hat Display title, short two-line description, compact tags, a byline/category row, and a direct archive link.
- **Dependencies / public API:** Native article, link and image elements; tags. The source card is a page composition rather than a dedicated exported component.
- **Representative use:** Each search result in the catalog grid.
- **Pilot fidelity:** Preserve prominent imagery, descriptive alternative text, responsive image cropping, fallback-cover treatment, editorial title hierarchy, and a clear outbound link.
