import { useState } from 'react';
import type { CatalogCategory } from '@workspace/api-client-react';
import { CategoryIcon } from '@workspace/creative-catalog-design-system/components/ui/category-icon';

type Props = {
  /** The entry's main shelf; it can't also be an extra shelf. */
  mainShelf: string;
  value: string[];
  onChange: (shelves: string[]) => void;
  shelves: CatalogCategory[];
  idPrefix: string;
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "Also on": extra shelves an entry appears on besides its main shelf, grouped like the sidebar. */
export function ShelfPicker({ mainShelf, value, onChange, shelves, idPrefix }: Props) {
  const [open, setOpen] = useState(false);
  const selected = value.filter((name) => !same(name, mainShelf));
  const toggle = (name: string) => {
    onChange(selected.some((current) => same(current, name)) ? selected.filter((current) => !same(current, name)) : [...selected, name]);
  };

  const groups = new Map<string, { name: string; shelves: CatalogCategory[] }>();
  for (const shelf of shelves) {
    if (same(shelf.name, mainShelf)) continue;
    const key = shelf.groupId || 'other';
    const group = groups.get(key) ?? { name: shelf.groupName || 'Other', shelves: [] };
    group.shelves.push(shelf);
    groups.set(key, group);
  }

  return (
    <div className="form-field shelf-picker" data-testid={`${idPrefix}-also-on`}>
      <span className="field-label" id={`${idPrefix}-also-on-label`}>Also on <span className="label-optional">Optional</span></span>
      <div className="chip-row" aria-labelledby={`${idPrefix}-also-on-label`}>
        {selected.map((name) => (
          <button type="button" key={name} className="chip chip-input selected cc-target" onClick={() => toggle(name)} aria-label={`Remove ${name}`} data-testid={`${idPrefix}-also-on-selected`}>
            {name} <span aria-hidden>×</span>
          </button>
        ))}
        <button type="button" className="btn btn-text shelf-picker-toggle" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-controls={`${idPrefix}-also-on-options`} data-testid={`${idPrefix}-also-on-toggle`}>
          {open ? 'Done' : selected.length ? 'Change shelves' : 'Add shelves'}
        </button>
      </div>
      {open && (
        <div className="shelf-picker-options" id={`${idPrefix}-also-on-options`}>
          {[...groups.values()].map((group) => (
            <div className="shelf-picker-group" key={group.name} role="group" aria-label={group.name}>
              <span className="shelf-picker-group-name"><CategoryIcon groupId={group.shelves[0]?.groupId} className="pixel-icon--sm" />{group.name}</span>
              <div className="chip-row">
                {group.shelves.map((shelf) => {
                  const on = selected.some((name) => same(name, shelf.name));
                  return (
                    <button type="button" key={shelf.id} className={`chip cc-target${on ? ' selected' : ''}`} aria-pressed={on} onClick={() => toggle(shelf.name)} data-testid={`${idPrefix}-also-on-option`}>
                      <CategoryIcon shelf={shelf.name} groupId={shelf.groupId} iconId={shelf.iconId} className="pixel-icon--sm" />{shelf.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
      <span className="field-hint">The entry is listed on these shelves too. Its main shelf (category) stays as set above.</span>
    </div>
  );
}
