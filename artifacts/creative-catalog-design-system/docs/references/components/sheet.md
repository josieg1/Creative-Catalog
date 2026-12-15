# Property sheets and group boxes

**Source:** `src/components/ui/sheet.tsx`; styles in `src/controls.css`. **Preview:** Forms and inputs → Property sheets.

- `Sheet` and `SheetRow`: label left, control (plus a mono hint) right. Rows stack below 600px. Use `muted` labels for unavailable rows.
- `SheetActions`: buttons on a top rule, right-aligned. Quiet actions go first, and the framed default (`<Button framed>`) goes last.
- `GroupBox`: a fieldset with its legend on the frame (mono caps); `dotted` for secondary groups.
- Pair it with `Input unavailable` for values the system sets.
