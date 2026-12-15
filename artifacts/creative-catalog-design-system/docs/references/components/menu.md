# Pop-up menus and select

**Source:** `src/components/ui/menu.tsx`; styles in `src/controls.css`. **Preview:** Forms and inputs → Pop-up menus and select.

- `Menu`: a panel with a hard shadow.
  - **Rows:** each has a mark column (check or icon), a label and a shortcut. There are also headings, dotted separators and unavailable rows.
  - **Interaction:** rows invert under the pointer or the arrow keys, and the chosen row blinks twice (60ms steps) before closing; with reduced motion there's no blink.
  - **Keyboard:** ↑ ↓ Home End move, typing a letter jumps, Return or Space chooses, Esc closes (focus returns to the trigger), Tab closes.
- `MenuButton`: any trigger. A render prop receives the ARIA and keyboard props.
- `Select`: a field-like button showing the value (and its icon), with a 2px hard shadow. While open it presses flat and inverts. ↓, ↑, Return or Space opens it with the current value highlighted.
