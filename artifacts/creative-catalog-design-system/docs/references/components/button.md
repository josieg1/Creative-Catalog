---
name: Button
description: Shared action primitive, including primary, quiet, and destructive actions.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/index.css:447-451`; `src/pages/catalog.tsx:222-230, 252-257`; `src/pages/item.tsx:235-238`.
- **Implementation evidence:** The product uses native `<button>` and `<a>` elements with `.button`, `.button.secondary`, and `.button.danger`. Primary uses deep green with warm-white text; secondary is transparent with a fine border; destructive is an outlined rust/red treatment. Hover changes emphasis, disabled actions remain visibly inactive, and pagination shows keyboard focus with an offset outline.
- **Representative use:** Retry catalog loading, clear filters, contribute, open an archive, edit/remove an entry, and move between pages.
- **Dependencies / public API:** Native button element. The source app also has a shadcn `components/ui/button.tsx` implementation, but its page compositions use the native `.button` styles; the design-system primitive keeps native semantics and exposes `variant`, `size`, and native button props.
- **Source-backed adaptation:** Preserve compact editorial sizing and square corners; add consistent focus-visible styling and minimum touch-friendly height. Do not use rust as the default primary action.
- **Pixel behaviour:** square with a 2px corner notch; no transitions — hover inverts instantly (filled → outlined, outlined → filled), `:active` thickens the inner frame in place without shifting layout bounds, focus is a dashed inset outline, disabled is a dashed outline with muted text. Quiet and link buttons show ASCII brackets on hover: `[ Label ]`.
- **ASCII grammar:** buttons are the reference for the shared interaction rules in `docs/AGENTS.md` (Interaction section): boxed variants reverse on hover, text variants take brackets, focus is dashed, press thickens the inner frame in place, disabled is a dashed box.
