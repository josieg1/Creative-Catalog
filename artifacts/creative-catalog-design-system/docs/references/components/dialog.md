---
name: Dialog
description: Accessible modal shell used for link inspection and capture.
---

- **Status / chunk:** implemented; chunk 3.
- **Source:** `artifacts/creative-catalog/src/components/ui/dialog.tsx:1-119`; use `catalog-capture-dialog.tsx:164-177`.
- **Implementation evidence:** The source wraps Radix Dialog Root, Trigger, Portal, Overlay, Close, Content, Header, Footer, Title, and Description. It provides overlay/content focus handling and a close affordance; the capture dialog adds a wider scrollable content surface.
- **Dependencies / public API:** `@radix-ui/react-dialog`, Lucide `X`, and shared Button styling. Use the same Radix behavior in the package.
- **Representative use:** URL capture and metadata review overlay.
- **Chunk plan:** Completed before Link capture and review.
