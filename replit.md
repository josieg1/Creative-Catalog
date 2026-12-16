# Creative Catalog

A shared, image-first index of visual archives, printed matter, tools and Are.na channels: people browse entries by shelf, group and tag, and add or edit finds.

## Design system — read before any UI change

> **Taking over the site redesign?** Start with `.agents/memory/site-redesign-guide.md`. It has the plan, the component map, the spacing rules and how to check your work.

The UI has one design system: `artifacts/creative-catalog-design-system`. Its rules live in
`artifacts/creative-catalog-design-system/docs/AGENTS.md`. Read it (and the relevant
`docs/references/components/*.md`) before changing anything visual, in the design system
or in the app. Do not invent colours, fonts, radii, shadows, motion or icons.

The hard rules, in short:

- **Colour:** strict grayscale. Light mode is white, dark mode is black, and dark mode follows the device. No cream, green or orange, and no accent colour. Use the token variables only (`--md-*` in the app, `--color-*` in the design system); never hex, rgb or hsl in components.
- **Type:**

  | Use | Font |
  | --- | --- |
  | Headlines | Redaction 20, bold |
  | Wordmark | Redaction 70 |
  | Titles and UI | Red Hat Display |
  | Body | Red Hat Text |
  | Small info (counts, labels, metadata) | Red Hat Mono |

  Redaction 20 headline sizes use a clear 32px / 40px / 48px / 72px hierarchy; browse headlines scale from 40px on desktop to 32px on narrow screens.
  Always use the font variables (`--font-display`, `--font-ui`, `--font-mono` …). Never use the small Redaction cuts.
- **Geometry:** square corners with the 2px pixel notch (`--notch`), dashed ASCII rules, `>` markers and `[ ]` brackets. No rounded corners and no drop shadows.
- **Spacing & three cooperating grids:**
  - **12-column grid:** responsive 4 / 8 / 12 columns (`--grid-columns`, `.cc-grid`, `.cc-col-*`) at the Material 3 window size classes (600, 840, 1200, 1600). Use `--window-margin`, `--window-gutter`, `--pane-spacer` and `--pane-fixed` rather than raw numbers.
  - **24px baseline grid:** `--baseline` (16px body × 1.5 = 3×8pt), headings at `24px / 48px / 72px` multiples, UI labels/hints at `16px / 20px` (no arbitrary fractional line-heights), and `.cc-baseline-rhythm` for reading copy.
  - **8pt spacing & control sizing:** multiples of 8 between components and regions (4, 12, 20 only inside a single control). Controls sit on exact 8pt heights: tags `24px`, compact buttons/choices/rows `32px`, default buttons/inputs/selects/choices `40px`, large/touch targets `48px`.
  - **By relationship:** use the rhythm tokens (`--space-related` 8 for eyebrow→heading/intro, `--space-group` 16 for heading→body and sibling controls, `--space-inset` 24 for intro→content and panel padding/gaps, `--space-section` 32, `--space-region` 64).
  - **Primitives:** layout comes from `layout.css` (`.cc-page`, `.cc-grid`, `.cc-panes`, `.cc-feed`, `.cc-baseline-rhythm`, `.cc-stack`, `.cc-cluster`, `.cc-target`).
  - **Touch targets:** at least 48px.
  - **Enforced:** `check:design` fails off-grid spacing, Tailwind half steps and other breakpoints. See AGENTS.md → "Spacing and layout".
- **Icons:** Streamline Pixel only; never use Lucide.
  - `PixelIcon` (`…/components/ui/pixel-icon`) for the UI's short names.
  - Any of the 662 library icons from `…/components/ui/pixel-icons`, as `<PixelIcon icon={pxMusicVinylRecord} />`. Browse them at `/design-system/#page=pixel-icon-library`.
  - Every shelf and group has its own icon in `…/components/ui/category-icon` (`<CategoryIcon shelf groupId />`). It shows in the sidebar, the results heading, the listing pills and the item page. **When you add a shelf, pair it with an icon there.**
  - Use icons generously where they help recognition. Size them with `--icon-size` or the `pixel-icon--sm|lg|xl` classes, never fixed pixels.
  - Keep the "Icons by Streamline, CC BY 4.0" credit.
- **Interaction (the ASCII grammar):**
  - Hover on a boxed control inverts it (reverse video). Hover on a text action shows `[ brackets ]`.
  - Selected is reverse video plus a `> ` caret; rows with an icon (category rows) skip the caret.
  - Focus is a 1px dashed outline. Pressed thickens the inner frame in place (no movement). Disabled is a dashed box with muted text.
  - Disclosure is `[+]` / `[-]`. Loading is stepped, never smooth.
  - No easing, fades or zoom. The one exception is the phone filters drawer, which slides in 6 steps.
- **Layout:**
  - Filter directories use square reverse-video rows and dotted horizontal dividers; expanded lists have no vertical left rule.
  - Shelf/tag labels (including the category above an item title) use paper with 1px ink borders and uppercase mono, not gray fills; tag prefixes have dotted cell dividers.
  - Secondary navigation and dialog escape actions (`Back to catalog`, `Enter manually`) use outlined buttons in sentence-case UI font (`--font-ui`), not bare text links or uppercase mono; back buttons use the compact 32px size so they don't crowd the listing title or image.
  - Applied filters use individually removable chips with no visible ACTIVE label or Clear all button. On desktop, chips share the Grid/List control row; on mobile they remain in a separate strip beneath the controls. The top-bar Add button matches the 40px search bar height on desktop and mobile, and mobile header/controls align flush to both window margins.
  - Images lead: thumbnails, with titles below them, never over them. Under each listing is a category pill and a quiet metadata line.
  - The Add button sits at the right of the top bar.
  - On phones, the site icon opens the filters drawer.

Where the styles live:

- **Tokens:** `tokens.json` in the design system is the single source for colours (light and dark), fonts and radius. `pnpm tokens` regenerates its `src/index.css`; never hand-edit generated files.
- **The site's theme:** the site's `src/index.css` imports the design system's `styles.css`, so token changes reach the site automatically. Dark mode follows the device through the design system's `.dark` class, set in the site's `index.html`.
- **The site's own stylesheet:** `artifacts/creative-catalog/src/app.css` holds no colour or font values. It aliases the tokens to the role names its components use (`--md-surface: hsl(var(--background))`) and lays out the site, including the ASCII interaction rules for the site's own classes. New grammar rules go in the grammar blocks at the end of `app.css` and of the design system's `src/preview/catalog.css`.
- **Shadcn kit:** `artifacts/creative-catalog/src/components/ui/*` is Replit's scaffolded shadcn kit. Only a few files are used; build new UI from design-system components or the app's classes, not new kit components.

**Retro feel in everyday UI.** The design system's core controls carry its retro character, drawn from Xerox property sheets:

- choice buttons;
- tabs;
- X checkboxes and round radios;
- pop-up menus and a select;
- property-sheet layout with group boxes;
- the framed default button and dithered unavailable fields.

They're styled by `controls.css`, and the patterns and `--shadow-hard` are tokens in `styles.css`. Prefer these to hand-built forms. See `AGENTS.md` → "Patterns and core controls".

**Design direction: a classic desktop GUI.** The design system has a desktop GUI layer, Xerox Star/GlobalView-led with a few System 6/7 details (no pinstriped title bars), in grayscale:

- styles in `gui.css`;
- components in `components/ui/gui`: windows, menus, property sheets with choice buttons and tabs, alerts, desktop icons and lists;
- classic reactions: press inverts, selections fill black, dotted focus, a chosen menu row blinks.

Dialogs on the site already use it: the Add button and Add window are the reference (GUI window chrome, close box, black title tab, status footer and see-through veil). The window opens without an animation. The rest of the site is meant to move toward it one area at a time. See `AGENTS.md` → "Desktop GUI layer" and the style guide's Desktop GUI pages. When moving an area, use those components rather than restyling the old ones.

**The style guide is part of the site.** The site's build also builds it into `dist/public/design-system`, so it's published at `/design-system/` and linked from the sidebar credit line.

**Enforcement:** `pnpm run typecheck` ends with `pnpm run check:design` (`scripts/check-design.mjs`). It fails on:

- hard-coded colours, including any colour value in `app.css`;
- `rounded-*`, `shadow-*`, `transition`, `duration-*`, `ease-*` and `animate-*` classes;
- Lucide imports;
- raw font families;
- new shadcn-kit imports.

Fix what it reports. Only add a `design-check-ignore` comment with a stated reason.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages, then the design check
- `pnpm run check:design` — the design check on its own
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/creative-catalog-design-system run tokens` / `run icons` — regenerate tokens / the pixel icon set
- Tests: `pnpm run test:catalog-pagination`, `test:catalog-images`, `test:catalog-descriptions`, `test:tag-merge`, `test:shelf-sort`, `test:catalog-links`
- Data scripts (preview by default, `-- --apply` saves; development database first): `descriptions:trim`, `catalog:retag`, `tags:merge`, `shelves:sort`, `thumbnails:backfill`, `links:check`
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- App: React + Vite, wouter, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/creative-catalog` — the app (pages in `src/pages`, shared pieces in `src/components`, styles in `src/app.css`)
- `artifacts/creative-catalog-design-system` — the design system package and its living style guide
- `artifacts/api-server` — the API (`src/routes/catalog.ts`); catalog logic in `src/lib` (shelves, facets, tags, descriptions, shelf sorting); data scripts in `src/scripts`
- `lib/api-spec/openapi.yaml` — API contract (regenerate the client after changes)
- `lib/db/src/schema/catalog-items.ts` — DB schema
- `artifacts/api-server/src/lib/catalog-shelves.ts` — shelves (stable ids) and the six shelf groups
- `.agents/memory/` — import rules and the outstanding shelves-and-tags plan (`catalog-shelves-and-tags-plan.md`)

## Architecture decisions

- Each shelf has a stable ID. To rename a shelf, keep its ID and add the old name to `legacyNames`.
- An entry has one main shelf (`category`) plus optional extra shelves (`extraCategories`). Shelf and group filters, and their counts, include the extra shelves; group totals count each entry once.
- Tags are `group:value` slugs (topic, medium, format, era, place, creator, source, source-type, collection-type) and drive the filters. Each entry's facet columns hold the full values.
- Guest suggestions are stored separately from published catalog rows. Only owner approval creates a public catalog entry; declined suggestions stay out of every public browse, detail, filter, and count response.
- Data clean-ups ship as scripts that preview first. They are never run at startup.

## Product

- **Name:** the site is **ccatalog.fun** (wordmark, page title and share titles). The repo, packages and folders keep the old `creative-catalog` names; don't rename them.
- **Browse:** an image wall, grid or list, 48 per page. Shelves are in six selectable groups, with tag filters and search.
- **Entries:** each entry page shows its main shelf, its "also on" shelves and its details, and can be edited (including thumbnail refresh).
- **Adding:** guests can paste a link or use the manual form to suggest an entry; every guest suggestion waits for owner review. The signed-in owner can create entries directly.
- **Owner review:** only the configured owner can access the `/admin` review inbox or create, edit, and delete published entries. The only visible sign-in link is in the site footer; the sign-in page itself is public. Owner credentials come from `CATALOG_OWNER_EMAIL` and `CATALOG_OWNER_PASSWORD`; `SESSION_SECRET` signs the short-lived browser session. The static build stays read-only.

## User preferences

- Minimal Material-style UI on the grayscale palette, following the design system above.
- Descriptions say what the site or channel is about, with no filler. Keep "Curated by …" and block counts on Are.na entries, and drop restated tags, "Opening selections", and generic praise.
- Tags should be shared across entries so they connect. Reuse existing tags instead of making variants.
- Are.na channels go on the topical shelves they fit.
- Data changes are previewed before they're applied.

## Gotchas

- Run `pnpm install` after pulling if a workspace package was added (for example, the design system is an app dependency).
- After an API spec change, run codegen. After a schema change, run `pnpm --filter @workspace/db run push` in development; Replit's Publish flow automatically applies additive schema changes (including `catalog_submissions` and its indexes) to the managed production database without replacing existing `catalog_items` rows. Keep `CATALOG_OWNER_EMAIL`, `CATALOG_OWNER_PASSWORD`, and `SESSION_SECRET` configured in secrets for production owner sign-in.
- Restart the API workflow after pulling server changes.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Design system rules: `artifacts/creative-catalog-design-system/docs/AGENTS.md`
- Outstanding shelves and tags work: `.agents/memory/catalog-shelves-and-tags-plan.md`
