# Desktop GUI layer

**Source:** `src/components/ui/gui.tsx` and `src/gui.css` (exported as `./gui.css`).
**Preview:** the Desktop GUI pages: Desktop, Windows, Menus, Controls and sheets, Alerts and scrolling, Interaction states.

A Xerox-led blend of Star/GlobalView and System 6/7, in grayscale. Import `gui.css` after `styles.css`, and wrap the area in `class="gui"`.

| Component | What it is | Interaction |
|---|---|---|
| `GuiWindow` | Title tab (icon + name), pinstriped title bar when `active`, close/zoom/collapse boxes, title-bar `commands`, optional `footer` | Pointer-down or focus activates; boxes invert while pressed; collapse rolls up to the title bar |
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

**Tokens** (in `gui.css`):
- `--gui-ink`, `--gui-paper`, `--gui-gray`: the design-system foreground, background and muted text.
- `--gui-dither`, `--gui-dither-light`, `--gui-desktop`: the 1px patterns.
- `--gui-stripes`: the title-bar pinstripes.
- `--gui-shadow`: the 2px hard shadow.
- `--gui-control-height`: 24px.

**Adopting on the site:** move one area at a time, for example the add dialog as a `GuiWindow` with a `.gui-sheet`, or the view switch as `GuiChoices`. Import `gui.css` once in the site's `index.css` after the design system's `styles.css`, wrap the area in `.gui`, and drop that area's old ASCII-grammar rules from `app.css`.
