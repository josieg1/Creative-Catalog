---
name: Text field
description: Labeled single-line and multiline text entry for search and catalog forms.
---

- **Status / chunk:** implemented; pilot chunk 1.
- **Source:** `artifacts/creative-catalog/src/index.css:415-417, 476-482`; `src/pages/catalog.tsx:208-211`; `src/pages/contribute.tsx:84-115`; `src/components/ui/input.tsx:1-21`.
- **Implementation evidence:** Search is a flat, muted-surface control with a visible border and icon. Contribution fields use uppercase mono labels, warm inset surfaces, modest padding, and a green focus border with a ring. The source Input primitive is a forwarded native input and accepts native input props.
- **Representative use:** Catalog search, title, archive URL, category, image URL, contributor, and description fields.
- **Dependencies / public API:** Native `input` and `textarea`; source app's standalone `Input` takes native input props and forwards its ref.
- **Source-backed adaptation:** Keep visible labels separate from placeholders, associate hint/error text, expose invalid state, and use tokenized focus rings that remain visible on both themes.
