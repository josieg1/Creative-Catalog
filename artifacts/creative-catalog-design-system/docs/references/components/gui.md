# Desktop GUI layer

**Source:** `src/components/ui/gui.tsx` and `src/gui.css` (exported as `./gui.css`).
**Preview:** the Desktop GUI pages: Desktop, Windows, Menus, Controls and sheets, Alerts and scrolling, Interaction states.

A Xerox-led blend of Star/GlobalView and System 6/7, in grayscale. Import `gui.css` after `styles.css`, and wrap the area in `class="gui"`.

| Component | What it is | Interaction |
|---|---|---|
| `GuiWindow` | Title tab (icon + name), black title tab and heavier rule when `active`, close/zoom/collapse boxes, title-bar `commands`, optional `footer` | Pointer-down or focus activates; boxes invert while pressed; collapse rolls up to the title bar |
| `GuiMenuBar` | Menu titles; `end` slot for status | Press opens; while open, pointing at another title switches; ↓ ← → Esc |
| `GuiMenu` | Rows with mark (check or icon), label, shortcut; separators; unavailable rows | Rows follow the pointer; the chosen row blinks twice then closes; ↑ ↓ Home End Return Esc |
| `GuiPopupButton` | A button that drops a `GuiMenu` (Xerox ☰) | Shows pressed while its menu is open |
| `GuiButton` | `isDefault`, `small`, `icon`, `iconOnly` | Inverts while pressed; default has the heavy frame |
| `GuiChoices` / `GuiMultiChoices` | Xerox choice buttons (one / several) | The chosen option is black; arrows move in single choice |
| `GuiTabs` | Property-sheet pages | Selected tab black; arrows switch pages |
| `GuiRow`, `GuiInput` | Labelled sheet rows, 1px fields | `unavailable` fields are dithered and inert |
| `GuiCheckbox`, `GuiRadio` | System 6/7 X checkbox, round radio | Pressing thickens the box |
| `GuiAlert` | Double-framed alert with icon and right-aligned buttons | Put `isDefault` + `autoFocus` on the safe default |
| `GuiDesktopIcon` | Icon tile + label on the desktop pattern | Click selects (Shift/⌘ adds), double-click or Return opens; `open` dithers the tile |
| `GuiList` | A window's table of rows | Click selects, double-click or Return opens, ↑ ↓ Home End move |
| `zoomRects(from, to)` | The opening zoom: dotted outlines stepping from the source rectangle to the window's | Six steps of 24ms, three outlines at a time, no easing; resolves at once with reduced motion |

**Tokens** (in `gui.css`):
- `--gui-ink`, `--gui-paper`, `--gui-gray`: the design-system foreground, background and muted text.
- `--gui-dither`, `--gui-dither-light`, `--gui-desktop`: the 1px patterns.
- `--gui-shadow`: the 2px hard shadow.
- `--gui-veil` (`--pattern-veil`): the see-through dither behind a modal window; class `.gui-veil`.
- `--gui-control-height`: 24px.

**Adopting on the site:** dialogs take the GUI window chrome. The Add window (`catalog-capture-dialog.tsx`) is the reference: the scaffold dialog with `gui-window` and `data-active="true"`, a `gui-titlebar` with `DialogClose` as the `gui-box--close` and the title in a `gui-title`, the core-control sheet in the body, a `gui-window-footer` status line, a `.gui-veil`-style backdrop, and focus returned to the Add button on close. It opens without a zoom animation. Its Add button is a GUI default button on the hard shadow. Other areas can move one at a time, for example the view switch as `GuiChoices`. Import `gui.css` once in the site's `index.css` after the design system's `styles.css`, wrap the area in `.gui`, and drop that area's old ASCII-grammar rules from `app.css`.
