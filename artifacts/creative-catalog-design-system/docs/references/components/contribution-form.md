---
name: Contribution form
description: Structured form for adding a public archive link to the collection.
---

- **Status / chunk:** implemented; chunk 2.
- **Source:** `artifacts/creative-catalog/src/pages/contribute.tsx:73-134`; form styles `src/index.css:471-488`.
- **Implementation evidence:** The form uses a compact editorial heading, required title/archive/category fields, category suggestions, optional tags/image/note/credit, field guidance, inline error feedback, and a primary submit action. A separate aside explains the kind of contribution that fits.
- **Dependencies / public API:** Text field, Tags, Button, and status/error messages. API mutation behavior remains app-owned and is not part of this package.
- **Representative use:** `/contribute`.
- **Chunk plan:** Completed after pilot approval; the story demonstrates editable fields, tags, submission, and success feedback without changing API contracts.
