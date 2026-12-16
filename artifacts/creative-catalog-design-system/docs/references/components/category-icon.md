# Category icon

**Source:** `src/components/ui/category-icon.tsx` (hand-written; imports from the generated `pixel-icons`).
**Preview:** Icons → Category icons.

Every catalog shelf and shelf group is paired with one Streamline Pixel library icon.

- `shelfIcons`: shelf name → icon.
- `groupIcons`: group id → icon, with `other` as the last resort.
- `categoryIcon(shelf, groupId)` returns the shelf's icon, else its group's, else `other`.
- `<CategoryIcon shelf groupId iconId className title />` renders it through `PixelIcon`. `iconId` selects a full-library icon for a custom shelf. It is decorative unless given a `title`.

**Where the site shows it:**
- sidebar group and shelf rows;
- the results heading (`.results-title-icon`, sized to `0.75em`, set 4px below the line box, with a 16px gap before the headline);
- the shelf pill under each listing and the item page's shelf line (¾ of `--icon-size-sm`);
- the "Also on" shelf picker.

**Rules:**
- **One icon per shelf.** Pick from the library by meaning, not by look.
- **Pair new shelves.** When a shelf is added (`catalogShelfDefinitions` / `catalogShelfGroupDefinitions` in the API), add it to `shelfIcons`. Until then it shows its group's icon.
- **Sizing:** icons inherit text colour and invert with the row on hover and selection (the ASCII grammar). Size them only with the `--icon-size` steps.
