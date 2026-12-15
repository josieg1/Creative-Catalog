# Creative Catalog component inventory

## Source and runtime

- **Source:** `artifacts/creative-catalog` in this workspace; extracted 2026-12-13.
- **Product:** Creative Catalog (previously branded “Margin Notes”), a shared index of visual archives, printed matter, and collected references.
- **Source files:** `src/index.css`, `src/App.tsx`, catalog/item/contribute pages, and the components cited by each family below.
- **Runtime:** React + TypeScript + Vite; CSS custom properties in `src/index.css`; Tailwind 4 utility layer; Wouter routing; Pixel icons (Streamline Pixel, CC BY 4.0, plus original glyphs); Radix Dialog for the capture overlay. Google Fonts loads Redaction 20 and Redaction 70 plus Red Hat Display, Red Hat Text, and Red Hat Mono.
- **Logo:** No standalone logo asset was supplied. The header uses the “Creative Catalog” wordmark (Redaction 70) with the pixel `book` icon.
- **Usage notes:** Source CSS and component structures document an editorial hierarchy: Redaction 20 headlines and a Redaction 70 wordmark, Red Hat Display titles and interface, Red Hat Text reading copy, Red Hat Mono small metadata, warm paper surfaces, deep green actions, sparing rust emphasis, image-first cards, fine borders, and square pixel-notched corners with ASCII-style details (dashed rules, `>` markers, bracketed labels). Catalog categories are primary shelves; tags refine across shelves. The source has no separate design-guidelines document.
- **Current visual direction:** The user later chose strict grayscale for the design system. Its light canvas is white, its dark canvas is black, and its semantic roles, illustrations, and tag markers use grayscale only; source imagery remains in color.
- **Material Design 3 adaptation:** Use semantic roles, consistent state tokens, visible keyboard focus, readable contrast, responsive layouts, and explicit loading/empty/error/success feedback. These interaction principles inform the system but do not reproduce Material component styling or assets.

## Family index and chunk plan

The inventory includes reusable primitives and catalog-specific compositions found in the source. The scaffold's unrelated shadcn demo families were removed.

| Rank | Family | Reference | Source dependencies | Evidence / representative use | Chunk | Status |
|---:|---|---|---|---|---:|---|
| 1 | Button | [button](components/button.md) | Native button; Lucide icons optional | Catalog actions in `src/pages/catalog.tsx:222-230, 252-257`; `.button` styles `src/index.css:447-451` | 1 — pilot | implemented |
| 2 | Text field | [text-field](components/text-field.md) | Native input, textarea, label | Search `catalog.tsx:208-211`; contribute fields `contribute.tsx:84-115`; source input primitive `components/ui/input.tsx:1-21` | 1 — pilot | implemented |
| 3 | Tags | [tag-patterns](components/tag-patterns.md) | Button, input, local selection state | `components/catalog-tags.tsx:1-170`; card/detail/edit usages | 1 — pilot | implemented |
| 4 | Image-led resource card | [resource-card](components/resource-card.md) | Link, image, tags, source action | `pages/catalog.tsx:54-79, 234-245`; CSS `src/index.css:424-443` | 1 — pilot | implemented |
| 5 | Catalog search and filters | [catalog-search-filters](components/catalog-search-filters.md) | Text field, Button, Tags | `pages/catalog.tsx:181-217`; category buttons and tag refinement | 1 — pilot | implemented |
| 6 | Resource details | [resource-details](components/resource-details.md) | Tags, Button, definition list | `pages/item.tsx:213-245`; responsive detail composition | 2 | implemented |
| 7 | Contribution form | [contribution-form](components/contribution-form.md) | Text field, Tags, Button, feedback | `pages/contribute.tsx:73-134`; required URL/category and optional context | 2 | implemented |
| 8 | Structured metadata editor | [metadata-facets](components/metadata-facets.md) | Text field, disclosure, Button | `components/catalog-facet-editor.tsx:1-145`; progressive disclosure and optional refresh | 3 | implemented |
| 9 | Resource editing form | [edit-form](components/edit-form.md) | Text field, Tags, metadata facets, Button | `pages/item.tsx:246-321`; edit and metadata review | 3 | implemented |
| 10 | Dialog | [dialog](components/dialog.md) | `@radix-ui/react-dialog`, Button | `components/ui/dialog.tsx:1-119`; used by capture flow | 3 | implemented |
| 11 | Link capture and review | [link-capture](components/link-capture.md) | Dialog, Text field, Tags, metadata facets, feedback | `components/catalog-capture-dialog.tsx:164-279`; inspect → review → save | 3 | implemented |
| 12 | Feedback and loading states | [feedback-states](components/feedback-states.md) | Button, semantic status roles | `pages/catalog.tsx:82-90, 218-231`; `pages/contribute.tsx:81, 117-120` | 4 | implemented |
| 13 | Pagination | [pagination](components/pagination.md) | Button, navigation landmark | `pages/catalog.tsx:250-260` | 4 | implemented |
| 14 | Pixel icons | [pixel-icon](components/pixel-icon.md) | `@iconify-json/streamline-pixel` (dev, generator only); CC BY 4.0 credit | Every catalog icon: search, layout toggle, filters, actions, dialogs, pagination, feedback | 5 | implemented |
| 15 | Desktop GUI layer | [gui](components/gui.md) | `src/gui.css` (exported `./gui.css`), Pixel icons, Category icons | Not yet used by the site: the style guide's Desktop GUI pages; the site adopts it part by part | 6 | implemented |
| 16 | Choice buttons | [choice-group](components/choice-group.md) | `controls.css` | View switch, era/facet choices (site adoption pending) | 7 | implemented |
| 17 | Tabs | [tabs](components/tabs.md) | `controls.css`, Choice buttons | Property-sheet pages (site adoption pending) | 7 | implemented |
| 18 | Checkboxes and radios | [checkbox](components/checkbox.md) | `controls.css` | "Also on" shelves, options (site adoption pending) | 7 | implemented |
| 19 | Pop-up menus and select | [menu](components/menu.md) | `controls.css`, Pixel icons | Main shelf, sort, entry actions (site adoption pending) | 7 | implemented |
| 20 | Property sheets and group boxes | [sheet](components/sheet.md) | `controls.css`, Text field, Button (framed) | Add and edit forms (site adoption pending) | 7 | implemented |

### Chunk gates

1. **Pilot (approved and implemented):** Button, Text field, Tags, Image-led resource card, Catalog search and filters.
2. **Discovery and contribution (implemented):** Resource details, Contribution form.
3. **Editing and capture (implemented):** Structured metadata editor, Resource editing form, Dialog, Link capture and review.
4. **Status and navigation (implemented):** Feedback and loading states, Pagination.
5. **Iconography (implemented):** Pixel icons, replacing Lucide line icons.

The pilot was approved before later chunks were built. The component stories use local examples only; persistence, API hooks, and catalog data remain owned by the existing application.
