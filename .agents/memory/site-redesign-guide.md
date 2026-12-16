# Site redesign guide: bring Creative Catalog onto the expanded design system

**For:** the Replit agent taking over the site redesign.
**From:** Josie, written with Claude, December 2026.
**Read before:** changing any page, component or style in `artifacts/creative-catalog`.

## What this is

The design system (`artifacts/creative-catalog-design-system`) has grown well beyond what the site uses. It now has:

- spacing and layout rules (Material 3 window classes, an 8-point grid);
- retro core controls in the spirit of Xerox Star / GlobalView property sheets;
- patterns (dither grays, dotted rules, one hard shadow);
- pixel icons paired with categories.

The site still mostly uses its own hand-built classes in `src/app.css`, with leftovers from its Material 3 origins. **The job:** redesign the site's pages with the design system's components, tokens and rules, page by page, without changing what the site does.

**The look we want:** refined, grayscale, a little retro, close to the Xerox property sheets.

**What we don't want:** a System 7 copy. Specifically:

- no striped title bars;
- no desktop windows around page content;
- no colour.

## Read these first

1. `artifacts/creative-catalog-design-system/docs/AGENTS.md`. This is the rulebook. Read these sections:
   - Icons;
   - Interaction (ASCII grammar);
   - **Spacing and layout**;
   - **Patterns and core controls**;
   - Desktop GUI layer, to know what *not* to bring onto the site.
2. The style guide. It is served at `/design-system` on the running site; build the app to see it. Every component has a page there with do's and don'ts. Look at the page before using a component.
3. `replit.md`, section "Design system": how enforcement works.
4. `docs/references/components/*.md` for each component you use.

## Ground rules

These all apply on every change.

- **Run `pnpm run typecheck` before every commit.** It ends with `check:design`, which must pass.
  - It fails on: hard-coded colours, rounded/shadow/transition classes, lucide icons, raw font families, and off-grid spacing or breakpoints.
  - Don't silence it with `design-check-ignore` unless there is a real reason, and write the reason in the comment.
- **Colour:** strict grayscale, from tokens only. `app.css` holds no colour values; its `--md-*` roles alias design-system tokens.
- **Geometry and motion:**
  - square corners with the 2px notch (`clip-path: var(--notch)`);
  - `--shadow-hard` is the only shadow;
  - states switch instantly: no easing, fades or slides, except the phone drawer's stepped slide.
- **Interaction:**
  - **ASCII grammar.** Boxed controls invert on hover; text actions get `[ brackets ]`; focus is a 1px dashed outline; pressed thickens the inner frame in place (no movement); disabled is dashed and muted.
  - **Selectable controls** (choices, tabs, checks) thicken their frame on hover instead of filling, so black always means "chosen".
- **Selected rows:** reverse video plus a `> ` caret, **except rows that already have an icon.** Category rows show their pixel icon and no caret, so the name keeps the room.
- **Icons:**
  - Streamline Pixel via `<PixelIcon>`, sized by `--icon-size*`;
  - categories use `<CategoryIcon>`;
  - icons are smoothed below 21px; use `.pixel-icon--crisp` only at 21px or larger.
- **Fonts:**
  - Redaction 20 for headlines; Redaction 70 for the wordmark only;
  - Red Hat Display, Text and Mono for everything else, with small info in Mono.
- **Keep behaviour and test ids.** Every `data-testid` stays, and so do URLs, keyboard behaviour and the API. This is a visual and structural redesign, not a feature change.
- **One page or component per commit,** with a before/after check (see "Checking your work").

## Spacing and layout rules

### Is it an 8-point grid?

Yes, with 4px half steps. That's the usual "soft" 8-point grid, and it matches the Design for Ducks spacing cheat sheet Josie shared:

- **Between components and layout regions:** multiples of 8 (8, 16, 24, 32, 48, 64).
- **Inside one component** (an icon beside its label, a tag's padding, a pill): 4, 12 or 20 are allowed.
- **Only for hairlines, the notch and 1px nudges:** 1px and 2px.
- **Off-grid values** (6, 10, 14px), Tailwind half steps (`p-1.5`) and arbitrary pixel classes fail the design check.

### Space by relationship

Space by relationship (proximity). Use the names, not raw numbers:

| Token | px | Use it between… |
|---|---|---|
| `--space-tight` | 4 | parts of one control (icon + label) |
| `--space-related` | 8 | items of one set: chips, label + field, title + meta line |
| `--space-group` | 16 | components in a group: form fields, parts of a card, sheet rows |
| `--space-inset` | 24 | the edge of a container and its content: card, panel, dialog, sheet body |
| `--space-section` | 32 | groups: page sections, a heading and the content it introduces |
| `--space-region` | 64 | major regions: header and body, end of page |

Large type (a hero) steps the rhythm up one level; it never invents values.

### Window size classes

Window size classes are the only breakpoints: 600, 840, 1200 and 1600px (use one less for `max-width`). Tailwind's `sm: md: lg: xl:` are already remapped to them.

The tokens change per class, so use them instead of fixed numbers:

| Token | Use |
|---|---|
| `--window-margin` | the page's side padding |
| `--window-gutter` | gaps between cards and tiles |
| `--pane-spacer` | the gap between panes |
| `--pane-fixed` | the filter pane width (304px) |

### Panes

- **840px and up:** two panes, the fixed filter pane and the flexible results pane.
- **Under 840px:** one pane, and filters slide in as a drawer (keep the current phone behaviour, including the site icon opening the drawer).

### Primitives

Use these from `layout.css` (already imported by the site):

- `.cc-page`, `.cc-panes`, `.cc-feed`;
- `.cc-stack`, `.cc-cluster`, `.cc-inset` with `data-space`;
- `.cc-measure`, `.cc-target`.

### Targets and density

- **Targets:** anything pressable is at least 48px on touch screens. Use `.cc-target` on small controls (tags, 16px checkboxes, icon buttons) instead of padding them out.
- **Density:** `data-density="-1"` is allowed on dense, mouse-driven views such as the edit sheet. It never applies to touch screens.

## Component map: what replaces what

| Site today | Replace with | Notes |
|---|---|---|
| `.segmented` view switch (Images / Grid / List), `pages/catalog.tsx` | `ChoiceGroup` | Keep icons and the `button-view-*` test ids (pass them through) |
| Applied filter chips | Individually removable chips; inline with Grid/List on desktop and in a strip beneath controls on mobile | No Clear all control; remove filters one at a time |
| Hand-built forms: item edit (`pages/item.tsx`), `catalog-facet-editor.tsx`, contribute page | `Sheet`, `SheetRow`, `GroupBox`, `SheetActions` | Labels left, controls right, stacking under 600px. Group Topics, Formats, Places and so on in `GroupBox`es |
| Save / Cancel / Reset rows | `SheetActions`: quiet actions first, `<Button framed>` default last | The framed button is the one Return submits |
| Values the system sets (created date, source type, catalog id) | `<Input unavailable>` | Dithered, not just faded |
| Main shelf choice | `Select` with category icons | Type-to-jump and the blink come free |
| "Also on" shelves, `shelf-picker.tsx` | `Checkbox` list inside a `GroupBox`, an indeterminate parent per shelf group | |
| Add dialog, `catalog-capture-dialog.tsx` | Design-system `dialog` + `Sheet`; `Tabs` if it grows past one page (Link / Details / Shelves) | Hard shadow, no radius. See the `LinkCaptureDialog` reference |
| Entry actions (edit, open source, remove) | `MenuButton` + `Menu` | Destructive item last, after a separator |
| Pagination | `CatalogPagination` | |
| Loading, empty and error states | `LoadingState`, `EmptyState`, `ErrorState` | |
| Toasts (`@/components/ui/toaster`) | Keep for now, but restyle: square, hard shadow, mono small text | |

Reference implementations already exist in the design system: `ResourceCard`, `ResourceDetails`, `EditResourceForm`, `ContributionForm`, `MetadataFacets`, `CatalogSearchFilters`. Start from them; don't rebuild from scratch.

**Desktop GUI on the site: dialogs only.** Josie asked for the Add button and Add window to look like the Desktop GUI, so windows that pop up now use the GUI window chrome. `gui.css` is imported by the site.
- **The reference:** `catalog-capture-dialog.tsx` and the `.app-bar-add` / `.capture-*` block at the end of `app.css`:
  - title bar with a close box and the black title tab;
  - paper body and status footer;
  - see-through veil;
  - focus returned to the button on close.
- **Other dialogs:** item edit confirmations, a delete alert and so on should follow the same pattern.
- **Still off the site:** the menu bar, desktop icons, and windows around page content.

## Work plan

Do the phases in order. Each phase ends with typecheck, build, a visual check and a commit.

### Phase 1: Layout shell and cleanup (`app.css`, `pages/catalog.tsx`)

1. Rebuild `.browse` on `.cc-panes` and `.browse-main` on `.cc-page`, so the shell takes margins, spacer and pane width from tokens. The app bar's left column stays the pane width; its right edge aligns with `--window-margin`.
2. Remove Material leftovers that break the rules:
   - about 40 `border-radius` declarations using `--md-shape-*` or pixel radii: square them, notch where it's a control or container;
   - 8 uses of `--md-elevation-*`: use `--shadow-hard` for overlays, nothing elsewhere;
   - 18 `transition` declarations: instant, except the drawer's stepped slide.
3. Replace raw spacing numbers in `app.css` with rhythm tokens where the relationship is clear. Spacing between components must be a multiple of 8.
4. Keep `.tile-*`, `.card-*` and `.list-*` visual output nearly identical in this phase; only the shell and spacing change.

### Phase 2: Browse page

- View switch → `ChoiceGroup`.
- Tag filters → `MultiChoice` or `TagList`.
- Results heading: group pill, headline with category icon, count. Keep its current structure; it already follows the rules.
- Tiles, cards and list rows:
  - inner spacing `--space-related`, card padding `--space-inset` where cards have padding;
  - captions in Red Hat Text, meta in Mono;
  - the image wall keeps its 20px row gap (a 4px half step is fine inside a tile).
- Feed grids use `--window-gutter`.
- Pagination → `CatalogPagination`; states → feedback-state components.

### Phase 3: Item page (`pages/item.tsx`)

- **Read view:** details as a property sheet. Labels in the left column, Mono for small info, `GroupBox` for facet groups, "Also on" shelves with icons.
- **Edit view:** `Sheet` + `SheetRow` + `SheetActions` (framed Save):
  - `Select` for the main shelf, `Checkbox` group for extra shelves;
  - `unavailable` inputs for system values;
  - `data-density="-1"` on desktop if the sheet is long.
- **Entry actions:** `MenuButton`.

### Phase 4: Add dialog and contribute page

- **Capture dialog:** design-system dialog, a `Sheet` inside, `Tabs` for steps if useful, framed default action.
- **Contribute page:** the same sheet layout, centred in `.cc-page` with `.cc-measure` for the intro text.

### Phase 5: Touch, keyboard and density pass

- **Touch:** `.cc-target` on every small pressable control.
- **Keyboard:** works everywhere, as each component's reference page lists (arrows in choices, tabs and menus; Esc closes; focus returns).
- **Scaffold kit:** remove imports from `@/components/ui/*` that are no longer used. `check:design` blocks new ones anyway.

## Checking your work

For every phase:

1. Run `pnpm run typecheck`, which ends with `Design check passed`.
2. Build the app (`pnpm --filter @workspace/creative-catalog run build`) and open:
   - `/` with a group and a shelf selected;
   - an item page and its edit mode;
   - the Add dialog;
   - `/contribute`;
   - `/design-system`.
3. Check widths 390 (compact), 700 (medium), 1000 (expanded), 1300 (large) and 1700 (extra-large), in light and dark.

   At each width, look for:
   - margins and gutters match the window class;
   - category names aren't truncated in the 304px pane;
   - selected category rows show their icon and no `>`.
4. Keyboard through each changed control.
5. Compare against the previous version. Nothing should move that the phase didn't mean to move.

## Definition of done

- Every page uses design-system components for:
  - controls: choices, tabs, checks, menus, selects, buttons, inputs;
  - forms: sheets and group boxes;
  - layout: panes, page, feed, stack and cluster.
- `app.css` holds only site-specific composition, no new primitives. It contains no:
  - radius or elevation;
  - easing transitions;
  - off-grid spacing;
  - non-window-class breakpoints.
- `check:design` passes; all test ids still exist; nothing the site does has changed.
- Update `replit.md` with anything a future agent needs to know, and note decisions in this file under "Decisions".

## Ask Josie before

- Changing what something does, removing a feature or changing copy beyond labels.
- Adding a colour, a new font, a new breakpoint, or a shadow other than `--shadow-hard`.
- Adding Desktop GUI pieces to the site beyond dialogs (menu bar, desktop icons, windows around page content).
- Running data scripts or production syncs (see `catalog-shelves-and-tags-plan.md`).

## Decisions

These are already made:

- **Three cooperating grids:** 12-column responsive layout (4 / 8 / 12 cols via `.cc-grid`), 24px vertical baseline (`--baseline` = 16px × 1.5 = 3×8pt), and 8pt spacing/control sizing (`24 / 32 / 40 / 48px` heights; 4px half steps only inside a single control). Window classes follow Material 3.
- **Vertical rhythm:** 8px eyebrow→heading/intro, 16px heading→body and between sibling controls, 24px intro→demo/content and panel padding/gaps.
- **Stationary press:** Never use `translate(...)` on `:active`; pressed controls thicken their inner frame or invert in place.
- **Filter pane:** 304px in every two-pane class.
- **Icons:**
  - category rows show their icon and drop the `> ` caret;
  - pixel icons are smoothed below 21px.
- **Site footer** (`components/site-footer.tsx`, `.site-footer`): quiet mono small print on every page, under a dashed rule. "Site by Josie Glassman" (links to josieglassman.design) on the left; Streamline icon credit, CC BY 4.0, Design system and Owner sign-in on the right. Credits live here, not in the filter sidebar.
- **Name:** the site is ccatalog.fun; code names stay `creative-catalog`.
- **Headline icon:** every results headline has an icon from baseline to ascender line; All items uses the catalog's book icon.
- **Phone headline:** 32px, the same proportion to item titles as desktop's 34px.
- **Add button and Add window:** a GUI default button on the hard shadow labelled "Add to catalog" (the + alone on phones and tablets), and a GUI window with a veil that opens without animation. The window's title bar is 48px with a 24px title tab (14px text, 16px icon) and the 24px close box on the right, its × always drawn. They are the pattern for every dialog.
- **Retro feel:** it comes from the core controls and patterns. No System 7 pinstripes; front windows are marked by a black title tab.
