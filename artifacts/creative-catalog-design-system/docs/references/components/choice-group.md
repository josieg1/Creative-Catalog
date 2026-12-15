# Choice buttons

**Source:** `src/components/ui/choice-group.tsx`; styles in `src/controls.css`. **Preview:** Forms and inputs → Choice buttons.

- `ChoiceGroup` picks one: `role="radiogroup"` with a roving tab stop. Arrow keys, Home and End move and choose, skipping disabled options and wrapping. `size="sm"`; `separate` gives notched buttons instead of a joined row.
- `MultiChoice` toggles several (`aria-pressed`). Separate buttons by default.
- **States:** rest is paper with a 1px ink rule. Hover thickens the frame. Pressed inverts in place (no movement). Chosen is filled black, bold. Focus is a dashed inner outline. Disabled is dashed and muted.
- **Use for** 2–6 short options that should stay visible. For more, use `Select`.
