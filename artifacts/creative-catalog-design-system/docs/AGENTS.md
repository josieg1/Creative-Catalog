# Creative Catalog Design System design system

This package defines a reusable visual language for the Creative Catalog. Other
artifacts can consume its tokens and components through the workspace package.

**How the catalog app uses it.** The site (`artifacts/creative-catalog`) takes its theme from
this package: its `src/index.css` imports `@workspace/creative-catalog-design-system/styles.css`
(Tailwind, the light and dark colour tokens, fonts, base layer and the responsive pixel-icon
sizing), and its icons from `components/ui/pixel-icon`, `components/ui/pixel-icons` and
`components/ui/category-icon`. The site's `src/app.css` holds no values of its own: it only gives
these tokens the role names its components use (`--md-surface: hsl(var(--background))`, font roles)
and lays out the site, including the ASCII interaction rules for the site's own classes. Dark mode
follows the device: the site's `index.html` sets this package's `.dark` class before first paint.
So a colour, font or radius changes here, in `tokens.json`, and reaches the site automatically.
`pnpm run check:design` (also run by `pnpm run typecheck`) fails on hard-coded colours (including
any colour value in the site's `app.css`), rounded/shadow/transition/animate classes, Lucide icons,
raw font families and new shadcn-kit imports.

**The style guide is published with the site** at `/design-system/`: the site's build also builds
this package's preview into `dist/public/design-system`, linked from the sidebar credit line.
Its current visual direction uses a strict grayscale palette with white light-mode
and black dark-mode canvases; the preview follows the device appearance by default
and also offers explicit Light and Dark choices.

## What's here

- `tokens.json` — the single source of truth (DTCG format): colors (full light
  and dark sets), typography, spacing, and radius.
- `scripts/build-tokens.mjs` — generates the outputs below from `tokens.json`.
- `src/index.css` — GENERATED token theme (web), exported as `./styles.css`.
- `src/generated/tokens.tsx` — GENERATED hex token object, the package's `.` and
  `./tokens` entry. Mobile (Expo) and other platforms import this.
- `public/favicon.svg` — GENERATED app icon from `tokens.json` + the title.
- `src/components/ui/` — the source-backed Creative Catalog components,
  exported as `./components/*`.
- `docs/references/component-inventory.md` and
  `docs/references/components/*.md` — the source-backed Creative Catalog family
  inventory, exact source references, current status, and chunk gates. Read the
  inventory and the relevant family reference before changing a catalog component.
- `src/preview/catalog.css` — authored editorial component/story styling that
  consumes the generated semantic token variables.
- `src/lib/` (`cn`) and `src/hooks/` — exported as `./lib/*` and `./hooks/*`.
- `src/App.tsx` — the entry point for the living style guide.
- `src/preview/DesignSystemBrowser.tsx` — the persistent grouped navigation,
  branded header, search, deep links, and active page shell.
- `src/preview/registry.tsx` — preview metadata (`DESIGN_SYSTEM` title,
  description) and ordered navigation. Overview comes first;
  Brand/Colors/Fonts/Layout precede Components; Content/Charts/Motion/Applied
  examples follow when applicable. Each group is a nav section whose entries
  are its nested pages. Empty optional groups stay hidden. Keep component pages
  loaded with `lazy(() => import(...))` so opening the preview does not download
  every story.
- `src/preview/foundations.tsx` — token-driven Overview, Colors, Fonts, and Layout
  pages.
- `src/preview/parts.tsx` — shared page helpers, including `Guidelines` for design
  and composition do's/don'ts (colour/component usage, hierarchy, voice and tone,
  not technical implementation notes). Populate it only with guidance derived
  from the source; omit it when the source documents no usage rules.
- `src/preview/demos/<component>.tsx` — component stories. Keep these stories and
  the registry aligned with the final web component inventory.
- `docs/consuming-web.md`, `docs/consuming-expo.md`, and
  `docs/consuming-slides.md` — platform-specific usage.
- `docs/migrating-web.md` and `docs/migrating-expo.md` — replacing scaffolded or
  existing local design-system implementations.

This package is source-backed by the existing Creative Catalog workspace app.
Its component library contains only the catalog families in the retained
inventory; the unrelated stock shadcn families and demos have been removed.
The first five families formed the reviewed pilot; all remaining inventory chunks
were built after approval.

The source uses a “Creative Catalog” wordmark (Redaction 70) and the pixel `book` icon in the app header but
has no standalone logo asset. The preview uses that existing treatment and does
not treat the placeholder favicon as a logo.

Every source file in this package is a `.tsx` file, including token, utility,
and hook modules with no JSX, so every export below is a single `*.tsx` glob. Do
not add `.ts` files here.

## What this package exports

```jsonc
".":              "./src/generated/tokens.tsx",
"./tokens":       "./src/generated/tokens.tsx",
"./styles.css":   "./src/index.css",
"./components/*": "./src/components/*.tsx",
"./lib/*":        "./src/lib/*.tsx",
"./hooks/*":      "./src/hooks/*.tsx"
```

Components import each other with relative paths internally, so they resolve
correctly when another package imports them through
`@workspace/creative-catalog-design-system/components/...`. Never use a `@/` alias inside
this package. Components added through shadcn may use this package's
`#components/*`, `#lib/*`, and `#hooks/*` imports from `package.json`; those are
consumer-safe because they resolve against this package.

## Icons

All icons are Streamline's free Pixel set (`@iconify-json/streamline-pixel`, CC BY 4.0), used
unmodified, generated by `pnpm icons` (`scripts/build-pixel-icons.mjs`). Never hand-edit the
generated files. The licence requires credit — "Icons by Streamline" with links to the set and
licence — wherever the icons ship (the site's sidebar and the preview carry it).

- `components/ui/pixel-icon` — the `PixelIcon` component and the short names the UI uses
  (`<PixelIcon name="search" />`), plus a few original glyphs (close, plus, chevrons, arrows, grid)
  drawn on Streamline's pixel pitch because the free set lacks them.
- Icons are decorative and ignore the pointer (`pointer-events: none` on `.pixel-icon`), so clicks always land on the control around them; `PixelIcon` keeps its artwork between renders.
- `components/ui/pixel-icons` — the whole library, 662 icons, one named export each
  (`pxMusicVinylRecord` …), used as `<PixelIcon icon={pxMusicVinylRecord} />`. Apps bundle only what
  they import. Browse and search them on the preview's "Pixel icon library" page.
- `components/ui/category-icon` — the pairing of every catalog shelf and shelf group with one
  library icon (`shelfIcons`, `groupIcons`, `<CategoryIcon shelf groupId />`). A shelf without a
  pairing shows its group's icon. When a shelf is added, pair it here. The preview's "Category
  icons" page shows every pairing.

Prefer a library icon to text-only UI wherever an icon helps recognition (categories, actions,
states, empty states). Icon size is responsive: set `--icon-size` (or use
`pixel-icon--sm|lg|xl`, or a `calc()` of those steps) rather than fixed pixel sizes.

## Interaction (ASCII grammar)

### Catalog directory and index-label conventions

- Filter rails use a quiet property-sheet surface, a compact mono `FILTERS` toolbar, a solid Categories `GroupBox`, and a dotted Tags `GroupBox`.
- Separate category groups, expanded lists, and tag groups with **1px dotted horizontal rules**. Keep outer panel frames solid where appropriate.
- Directory selections are full-width, square reverse-video bars. Do not notch or round these rows. Expanded child lists have no vertical left rule or inset container margin; indent only their labels.
- **Full 1-bit ink:** Avoid washed-out gray text or gray outlines in the catalog UI — map borders, rules, hints, counts, and secondary labels to foreground ink (`hsl(var(--foreground))`), reserving dashed frames and `--pattern-dither-light` to distinguish disabled states.
- Shelf pills and tag labels (including the category above an item detail title) use paper backgrounds, 1px hairline borders, and uppercase `--font-mono` — never flat gray fills. Tag labels separate an uppercase group prefix from its value with a dotted vertical rule.
- Applied filters appear in a compact strip with removable chips and a small outlined `Clear all` button. Do not add a visible `ACTIVE` label; retain the accessible “Active filters” name.
- **Buttons vs. category/tag pills:** Secondary navigation and dialog escape actions (`Back to catalog`, `Enter manually`) use crisp 1px outlined buttons (`btn-outlined` / `variant="outline"`) in the sentence-case UI font (`--font-ui`), never bare text links and never uppercase mono. Back buttons use the compact `32px` button size (`size="sm"` / `.btn-back`, with `.cc-target` for touch reach) and tight bottom margin (`--space-group`) so they sit lightly above detail content without crowding the image or title. Reserve uppercase `--font-mono` for category pills, tag prefixes, and toolbar/legend labels so buttons and tags stay visually distinct.
- **Top bar height parity:** Match the `Add` button height (`40px`) to the search bar across both desktop and mobile viewports.
- **Unified chip hover:** Every interactive tag and filter chip must invert cleanly to reverse video (`var(--ink)` background with `var(--paper)` text, and back on selected chips) without conflicting higher-specificity text-color rules.
- **Results header alignment & 8pt rhythm:** Reserve a `24px` category-pill row even when no parent category is available, so the headline stays at the same vertical position across pages. On desktop, align that row with the `Filters` toolbar. Keep `8px` (`--space-related`) between the pill row and headline, then `16px` (`--space-group`) before the dotted rule. Align the headline horizontally (`align-items: center`) with the `Filters` and `Grid / List` controls on one row (wrapping cleanly only if a long mobile title runs out of room), and place the item count `8px` (`--space-related`) below the headline row.
- **Two view modes & Grid baseline alignment:** Offer **Grid** (default 1:1 square photo wall) and **List** only — no separate Images vs. Grid split. Use 3 columns on standard desktop (`840px–1599px`), 4 columns on wide monitors (`>= 1600px`), and 2 columns on phones (`< 840px`), with `32px` (`--space-section`) column gutters, `48px` (`--space-12`) desktop row gaps (`32px` on mobile), and `1 / 1` square photos so every listing has substantial gallery presence. Stack the `[Category]` pill directly below the photo, the source/era metadata underneath the pill (`flex-direction: column; align-items: flex-start; gap: 4px`, no pill truncation), and the full **title** underneath (`4px` gap, natural wrapping — no single-line ellipsis), matching the `[Category] → Title` hierarchy on Category and Item pages so every card stacks identically across all viewports.
- Keep `Grid / List` together on one non-wrapping row. If space runs out, move the whole group beneath the heading instead of splitting its options.
- Searches use paper backgrounds and hard 1px hairlines. Pressed controls stay stationary.
- Desktop filter widths may resize from 240–480px in 8px steps, defaulting to 304px. Preserve the mobile drawer, align the top bar, and offer keyboard resizing and reset.

Every interactive element follows the same eight rules, defined once at the end of
`src/preview/catalog.css` (the consuming app mirrors them). States switch instantly,
like a terminal redraw: no easing, fades, zoom or rotating chevrons.

| State | Boxed control (button, chip, row, toggle) | Text action (link, back, quiet button) |
|---|---|---|
| Hover | Reverse video: ink and paper swap | `[ label ]` brackets appear; space is reserved so nothing shifts |
| Selected | Reverse video; list rows add a `> ` caret, except rows that already have an icon (the name keeps the room) | — |
| Focus | 1px dashed outline, inset 4px (survives the corner notch) | 1px dashed outline, 2px outside |
| Pressed | Heavier 2px inner frame in place (no movement) | — |
| Disabled | Dashed box, muted ink, no hover | Brackets stay hidden |
| Disclosure | `[+]` closed, `[-]` open, in Red Hat Mono | — |
| Busy | Spinner turns in 8 steps; skeletons are stepped scanlines | — |
| Cards | Image gets a hard 1px frame; the title reverses | — |

Inputs keep a hard 1px rule that turns to ink on hover and gains the dashed focus
outline; the caret is a block where the browser supports `caret-shape`. Text
selection is reverse video. Do not add hover colors, shadows or transitions outside
these rules; if a new control needs a state, pick the row above that fits it.

## Spacing and layout

Layout uses **three cooperating grids** that share exact 8px multiples so horizontal placement, vertical text rhythm, and UI spacing agree on every pixel. Tokens come from `tokens.json` (`spacing`, `layout`) and are generated into `styles.css`; layout primitives live in `layout.css` (export `./layout.css`, import after `styles.css`). Style guide: Layout → 8pt grid and spacing, 12-column grid and panes, Baseline grid, Targets and density.

| Grid | Axis / role | Default | CSS primitive |
|---|---|---|---|
| 12-column | Horizontal block placement | 4 / 8 / 12 cols · 8 / 16 / 24px gutter | `--grid-columns`, `.cc-grid`, `.cc-col-*` |
| Baseline | Vertical text rhythm | 24px (16px body × 1.5 = 3×8pt) | `--baseline`, `.cc-baseline-rhythm` |
| 8pt spacing | Margins, padding, gaps, control heights | 8, 16, 24, 32, 40, 48, 64, 96px (4px inside controls) | `--space-*`, `.cc-stack`, `.cc-cluster` |

**Scale & element sizing.** `--space-0 … --space-24`: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96px. Tailwind's numeric classes give the same values (`p-4` = 16px).
- Between components and layout regions, use multiples of 8.
- 4, 12 and 20 are only for micro-spacing inside a single control (icon beside label, tag padding).
- 1px and 2px are only for hairlines and the 2px notch.
- Interactive controls snap to exact 8pt heights: tags/pills `24px`, compact buttons/choices/rows `32px`, default buttons/inputs/selects/choices `40px`, large buttons/touch targets `48px`.

**Baseline grid (`--baseline: 24px`).** Body copy is `16px / 24px` (`--baseline`), headings snap to integer multiples (`24px`, `48px` `--baseline-2`, `72px` `--baseline-3`), and UI labels/hints use `16px` or `20px` line-heights rather than arbitrary fractional values (`1.55`, `1.65`, `1.7`).

**Rhythm (space by relationship).** The closer two things are related, the less space between them. Prefer these names to raw steps:

| Token | Value | Between |
|---|---|---|
| `--space-tight` | 4px | Parts of one control (icon and label) |
| `--space-related` | 8px | Items of one set: eyebrow → heading/intro, chips, label + field, title + meta |
| `--space-group` | 16px | Components in a group: heading → body, eyebrow → direct demo, form fields, sheet rows |
| `--space-inset` | 24px | Intro paragraph → live content/table/demo; container padding (card, panel, dialog, sheet); gaps between panels |
| `--space-section` | 32px | Major page sections, header top padding |
| `--space-region` | 64px | Major regions: end of page |

For a hero or other large type, step the rhythm up one level rather than inventing values.

**Window size classes & 12-column grid.** Layouts change only at these widths. Tailwind's `sm: md: lg: xl:` are remapped to them. Per class, `--grid-columns`, `--window-margin`, `--window-gutter`, `--pane-spacer` and `--pane-fixed` change on their own:

| Class | Width | Columns | Margin | Gutter | Pane spacer | Panes |
|---|---|---|---|---|---|---|
| compact | < 600 | 4 | 16 | 8 | — | 1 (others stack or slide in) |
| medium | 600–839 | 8 | 24 | 16 | — | 1 |
| expanded | 840–1199 | 12 | 24 | 16 | 24 | 2 |
| large | 1200–1599 | 12 | 24 | 16 | 24 | 2 |
| extra-large | ≥ 1600 | 12 | 32 | 24 | 24 | 2 |

- **Panes:** one flexible pane; any other has a fixed width (`--pane-fixed` 304px, `--pane-supporting` 360px).
- **Content width:** page content stops growing at `--content-max` (1920px); reading text at `--measure` (68ch).

**Primitives (`layout.css`):**

| Class | Use |
|---|---|
| `.cc-page` | Page body with window margins |
| `.cc-grid` / `.cc-col-2..12` | Responsive 4 / 8 / 12-column layout grid with `--window-gutter` |
| `.cc-panes` | List–detail; `--supporting` for a right pane, `--split` for equal panes; stacks under 840px |
| `.cc-feed` | Card grid with the window gutter; set `--feed-min` |
| `.cc-baseline-rhythm` | Vertical editorial reading flow locked to `--baseline` (24px) |
| `.cc-stack` / `.cc-cluster` / `.cc-inset` | Column, wrapping row and padding, spaced with `data-space="tight / related / group / inset / section / region"` |
| `.cc-measure` | Reading line length |
| `.cc-target` | Invisible hit area of at least `--target-min` (48px on touch screens, 24px with a mouse) around a small control |
| `[data-density="-1" or "-2"]` | Control heights 4px shorter per step, for dense mouse-driven views. Touch screens ignore it |
| `.cc-show-grid` / `.cc-show-baseline` | 8pt spacing grid and 24px baseline overlays while building |

**Enforced by `pnpm run check:design`:**
- spacing values in the checked CSS that are off the grid;
- Tailwind half steps (`p-1.5`) and arbitrary pixel spacing (`gap-[13px]`) in app and design-system code;
- width breakpoints other than 600, 840, 1200 and 1600 (or one less for `max-width`).

**Icons and the grid.** Pixel icons are 21-pixel art. Below 21px they render smoothed; `.pixel-icon--lg`, `--xl` and `--crisp` keep them crisp.

## Patterns and core controls (the retro feel)

The system's retro character comes from Xerox Star/GlobalView property sheets, not from copying any one system's window chrome. It lives in two places, and both ship with the package.

**Patterns.** These are tokens in `styles.css`, from `scripts/theme-template.css`. They follow light and dark mode.

| Token | What it is | Use it for |
|---|---|---|
| `--pattern-dither` | 1px checkerboard of ink, a 50% gray | Strong gray texture |
| `--pattern-dither-light` | 1px checkerboard of muted ink, a light gray | Unavailable fields, placeholders |
| `--pattern-desktop` | Quiet checkerboard | Large surfaces behind windows or cards |
| `--pattern-rule-dotted` | Dotted rule | Menu separators, soft dividers |
| `--shadow-hard` | 2px offset, no blur | Menus, selects, dialogs and windows. It is the only shadow |
| `--notch` | The 2px corner notch | Square corners |

**Core controls.** Styles are in `controls.css`, exported as `./controls.css`; import it after `styles.css`.

| Component | File | What it is |
|---|---|---|
| `ChoiceGroup`, `MultiChoice` | `components/ui/choice-group` | Xerox choice buttons: one or several of a set, the chosen ones filled black |
| `Tabs` | `components/ui/tabs` | Property-sheet pages |
| `Checkbox`, `Radio`, `RadioGroup` | `components/ui/checkbox` | An X for checked, a bar for partly checked; round radios, the one round control |
| `Menu`, `MenuButton`, `Select` | `components/ui/menu` | Pop-up menus. Rows invert; the chosen row blinks twice; type a letter to jump. Select shows its value and has the hard shadow |
| `Sheet`, `SheetRow`, `SheetActions`, `GroupBox` | `components/ui/sheet` | Labelled two-column rows that stack on phones; actions on a rule; group boxes with the title on the frame |
| `Button framed` | `components/ui/button` | The default action (the one Return answers): a heavier inner frame. Put it last |
| `Input unavailable` | `components/ui/input` | A value set by the system: dithered, not just faded |

These controls follow the ASCII grammar, with one refinement for selectable controls (choices, tabs, checkboxes, radios):

- **Hover** thickens the frame instead of inverting, so hover never looks like "selected".
- **Pressed** inverts in place (no movement).
- **Selected** is filled black, or marked with the X or dot.
- **Focus** is a 1px dashed outline.
- **Disabled** is a dashed rule.
- **Menus:** rows invert under the pointer and arrow keys.

For editing an object's properties, use the sheet layout. When to use what:

- **2–6 short options:** choice buttons.
- **Longer lists:** a `Select`.
- **Several of a short set:** `MultiChoice` or checkboxes.
- **Grouping:** wrap related rows in a `GroupBox`.

The Desktop GUI layer (next section) is the reference for desktop chrome: windows, menu bars, desktop icons. Use the core controls above for everyday UI.

## Desktop GUI layer

A classic desktop vocabulary that the site will move toward. It's led by Xerox Star/GlobalView:

- property sheets;
- choice buttons whose chosen option is filled black;
- labelled title tabs;
- flat icons on a dithered desktop.

From System 6/7 it takes only a few details: close/zoom/collapse boxes, menus, alerts and scroll bars. There are no pinstriped title bars, on purpose, so it doesn't read as a System 7 copy; the front window is marked by a black title tab and a heavier rule instead. It is strict grayscale; grays are 1-pixel dither patterns of the ink colour.

- **Styles:** `src/gui.css`, exported as `./gui.css`. A consumer imports it after `styles.css`, and wraps a GUI area in an element with the `gui` class (classic focus, no transitions).
- **Components:** `components/ui/gui`.
  - Windows: `GuiWindow`.
  - Menus: `GuiMenuBar`, `GuiMenu`, `GuiPopupButton`.
  - Buttons and choices: `GuiButton`, `GuiChoices`, `GuiMultiChoices`, `GuiTabs`.
  - Fields: `GuiRow` inside `.gui-sheet`, `GuiInput`, `GuiCheckbox`, `GuiRadio`.
  - Other: `GuiAlert`, `GuiDesktopIcon`, `GuiList`.
  - Scroll areas: the `gui-scroll` class.
- **Style guide:** the "Desktop GUI" group. "Desktop" is a working scene built from catalog content.

How the layer reacts. This is the classic GUI grammar: controls react to press and selection, not to hover.

| State | Look |
|---|---|
| Rest | Paper fill, 1px ink rule |
| Hover | Nothing changes on controls; only menu rows and list rows follow the pointer |
| Pressed | Inverted while the pointer, Space or Return is down |
| Selected | Stays inverted: chosen choice buttons, tabs, list rows, desktop icons (icon tile and label) |
| Focus | 1px dotted rectangle just inside the control |
| Default button | A heavier inner frame; answers Return |
| Unavailable | Dotted rule, dithered gray fields, gray text; nothing reacts |
| Front window | Black title tab, heavier rule under the title bar, live boxes and commands; windows behind are flat, gray and boxless |
| Open icon | An icon whose window is open has a dithered tile |
| Choosing | The chosen menu row blinks twice (60ms steps) before the menu closes; no blink with reduced motion |

Keyboard:

- **Menus:** ↓ opens; ↑ ↓ Home End move; ← → switch menus; Return or Space chooses; Esc closes and returns focus to the title.
- **Choice groups and tabs:** arrows move and choose, skipping unavailable options, and wrap round.
- **Lists:** ↑ ↓ select; Return opens.
- **Desktop icons:** Return opens; Space selects; Shift- or ⌘-click adds to the selection; double-click opens.

Rules:

- **Shadows:** the 2px hard offset shadow (`--gui-shadow`) is the only shadow in the system, for windows, menus and alerts.
- **Round shapes:** radio buttons are the only round control.
- **Sizes and icons:** keep control heights on `--gui-control-height` (24px). Icons come from the pixel library.
- **Opening a window:**
  - **Zoom:** a window zooms out of what opened it. Call `zoomRects(from, to)` from `components/ui/gui` with the window at `opacity: 0` (still focusable) until it resolves. It draws six stepped dotted outlines; with reduced motion it draws none.
  - **Veil:** a modal window sits on `.gui-veil` (`--pattern-veil`, a see-through dither), never a dark tint.
  - **Close box:** empty at rest; it shows its × on hover, focus and touch screens, and has a 48px touch target.
  - **Focus:** closing returns focus to what opened the window.
- **On the site:** windows that pop up (dialogs) use the GUI window chrome. `gui.css` is imported by the site, and the Add window is the reference: a `.gui-window` with a `.gui-titlebar` (close box, black title tab), a paper body holding the core-control sheet, and a `.gui-window-footer` status line. Menu bars, desktop icons and windows around page content stay off the site.
- **Two grammars for now:** the site still uses the ASCII grammar above (hover inverts), and the GUI layer uses the classic one (press inverts). When a part of the site moves to GUI components, it takes the classic grammar with them, so don't mix the two inside one control group.

## Editing and maintaining the design system

Edit `tokens.json` only, then run `pnpm tokens`; the dev server also regenerates
on change. Never hand-edit `src/index.css` or `src/generated/tokens.tsx`.

Every implemented user-facing family under `src/components/ui/` must have exactly
one family story in `src/preview/demos/` covering its variants, sizes, and
important states. Register each implemented family once in
`src/preview/registry.tsx`. A family marked pending in the inventory has no
component module, story, or registry entry until its chunk is approved and built.
Register component pages with dynamic imports; do not eagerly import stories.

Native components live under `src/components/native/`. Match an existing web
component family's public API wherever React Native supports it, and document
platform-required differences in "What's here". Native components are not
imported into the web-only Vite preview.

Keep `DESIGN_SYSTEM.title` and `DESIGN_SYSTEM.description` accurate. Update
`NAV_GROUPS` whenever the system gains or loses a foundation, content guideline,
chart, motion rule, or applied example.

## Keep it template-ready

This design system is a prime candidate to be saved to the workspace as a
reusable template, and a template is packaged as this one directory alone. Keep
it self-contained as you maintain it so that save works: use concrete dependency
versions (never `catalog:`), keep `tsconfig.json` standalone (never `extends` a
workspace-relative base), and never import from a sibling artifact or a shared
`@workspace/*` lib. A saved template is consumed as a read-only style donor
(re-authored from, not rebuilt), so keep the generated `src/index.css` and
`src/generated/tokens.tsx` committed so the template carries a readable theme
snapshot. If maintenance ever introduces a cross-artifact or workspace-lib
dependency, load the `prepare-artifact-template` skill and follow it to pull the
dependency back in before the user saves the template.

## Prototyping on the canvas

Use the mockup-sandbox skill's "Design systems" flow. It creates a sandbox entry
for `@workspace/creative-catalog-design-system` and renders mockups using this package's
theme and components.

## Consuming this package

Never copy token values, component source, hooks, or these docs into a consuming
artifact. Add `@workspace/creative-catalog-design-system` as a `workspace:*` dependency,
run `pnpm install`, and import directly from this package. Slide decks are the
one exception: SDM documents cannot import packages or CSS, so follow
`docs/consuming-slides.md` to translate tokens into each slide document's
`theme` instead.

Read only the guides required by the current task:

- Building or styling web UI: `artifacts/creative-catalog-design-system/docs/consuming-web.md`
- Building or styling Expo UI: `artifacts/creative-catalog-design-system/docs/consuming-expo.md`
- Building or styling a slide deck: `artifacts/creative-catalog-design-system/docs/consuming-slides.md`
- Replacing an existing or scaffolded web theme/component library:
  `artifacts/creative-catalog-design-system/docs/migrating-web.md`
- Replacing existing or scaffolded Expo theme/hooks/components:
  `artifacts/creative-catalog-design-system/docs/migrating-expo.md`

A freshly scaffolded app counts as a migration when it still contains local
theme, hook, or component copies that this package supersedes. Read the platform
consumption guide first, then its migration guide before authoring UI.

For web/static consumers, follow the workspace dependency placement rules from
the pnpm-workspace skill. Expo is a runtime consumer, so the package belongs in
`dependencies`.

Before migrating an entire app, render one platform-appropriate primitive from
the package and run the consumer's typecheck and dev server. Proceed only after
the import resolves and the primitive uses this design system's theme.

## Universal rules

- Run `pnpm run typecheck` (which includes `pnpm run check:design`) after any UI change
  and fix what it reports rather than adding `design-check-ignore`; use that comment
  only with a stated reason, for a value that genuinely cannot be a token.

- Match exact token values. Do not invent colors, fonts, spacing, or radii in a
  consuming app.
- Keep product data, navigation, application state, and product-specific
  compositions in the app. Product-agnostic visual primitives belong here.
- Read these docs in place. Do not copy them into another artifact.
