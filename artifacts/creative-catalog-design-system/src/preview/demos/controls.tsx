import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ChoiceGroup, MultiChoice } from '../../components/ui/choice-group';
import { Tabs } from '../../components/ui/tabs';
import { Checkbox, RadioGroup } from '../../components/ui/checkbox';
import { Menu, MenuButton, Select, type MenuItem } from '../../components/ui/menu';
import { GroupBox, Sheet, SheetActions, SheetRow } from '../../components/ui/sheet';
import { PixelIcon } from '../../components/ui/pixel-icon';
import { categoryIcon } from '../../components/ui/category-icon';
import { pxInterfaceEssentialBin, pxInterfaceEssentialPrint, pxContentFilesNote } from '../../components/ui/pixel-icons';
import { Guidelines } from '../parts';

const shelves = ['Typography', 'Posters', 'Music', 'Packaging', 'Moving Image', 'Photography'];

/* ---------------------------------------------------------------- Choice buttons */
export function ChoiceButtonsDemo() {
  const [view, setView] = useState<'images' | 'grid' | 'list'>('images');
  const [era, setEra] = useState('1960s');
  const [topics, setTopics] = useState<string[]>(['lettering', 'print']);
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">One of a set · ChoiceGroup</p>
        <p className="cc-body-copy">Xerox choice buttons: a joined row, the chosen option filled black. Hover thickens the frame (it never fills, so it can't look chosen); pressing inverts. Arrow keys move and choose, skipping unavailable options.</p>
        <div className="cc-demo-row">
          <ChoiceGroup label="View" value={view} onChange={setView} options={[
            { value: 'images', label: <><PixelIcon name="image" />Images</> }, { value: 'grid', label: <><PixelIcon name="grid" />Grid</> }, { value: 'list', label: <><PixelIcon name="list" />List</> },
          ]} />
          <ChoiceGroup label="Era" size="sm" value={era} onChange={setEra} options={[...['1950s', '1960s', '1970s', '1980s'].map((value) => ({ value, label: value })), { value: '1990s', label: '1990s', disabled: true }]} />
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Several of a set · MultiChoice</p>
        <p className="cc-body-copy">Separate notched buttons, each toggles. For short sets of tags or facets.</p>
        <MultiChoice label="Topics" values={topics} onChange={setTopics} options={['lettering', 'print', 'swiss', 'grid', 'vintage', 'signage'].map((value) => ({ value, label: value }))} />
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use choice buttons for 2–6 short options that should all stay visible; use a Select for longer lists.' },
        { kind: 'dont', text: 'Don’t fill an option on hover — black always means chosen.' },
      ]} />
    </div>
  );
}

/* ---------------------------------------------------------------- Tabs */
export function TabsDemo() {
  const [tab, setTab] = useState<'entry' | 'tags' | 'shelves' | 'history'>('entry');
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Property-sheet pages</p>
        <Tabs label="Entry properties" value={tab} onChange={setTab} tabs={[{ value: 'entry', label: 'Entry' }, { value: 'tags', label: 'Tags' }, { value: 'shelves', label: 'Shelves' }, { value: 'history', label: 'History', disabled: true }]}>
          {tab === 'entry' && <p className="cc-body-copy">Title, source and main shelf live on this page.</p>}
          {tab === 'tags' && <p className="cc-body-copy">Topics, formats and eras.</p>}
          {tab === 'shelves' && <p className="cc-body-copy">The shelves this entry also appears on.</p>}
        </Tabs>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use tabs to split one object’s properties into pages; keep every page’s fields related.' },
        { kind: 'dont', text: 'Don’t use tabs for navigation between places — that’s what links and the sidebar are for.' },
      ]} />
    </div>
  );
}

/* ---------------------------------------------------------------- Checkboxes and radios */
export function ChecksDemo() {
  const [layout, setLayout] = useState('grid');
  const [also, setAlso] = useState<string[]>(['Posters']);
  const all = also.length === shelves.length;
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Checkboxes</p>
        <p className="cc-body-copy">An X marks a checked box, as on early desktops; a bar marks a partly checked parent. The whole label row is the target.</p>
        <div className="cc-checks cc-checks--stack">
          <Checkbox label="All shelves" checked={all} indeterminate={!all && also.length > 0} onChange={() => setAlso(all ? [] : shelves)} />
          <div className="cc-checks" style={{ paddingLeft: 26 }}>
            {shelves.map((shelf) => <Checkbox key={shelf} label={shelf} checked={also.includes(shelf)} onChange={() => setAlso((list) => list.includes(shelf) ? list.filter((name) => name !== shelf) : [...list, shelf])} />)}
          </div>
          <Checkbox label="Unavailable" disabled />
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Radios</p>
        <p className="cc-body-copy">Round, the one round control in the system.</p>
        <RadioGroup name="demo-layout" label="Layout" value={layout} onChange={setLayout} options={[{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }, { value: 'images', label: 'Images' }, { value: 'slides', label: 'Slides', disabled: true }]} />
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Pop-up menus and select */
export function MenusDemo() {
  const [shelf, setShelf] = useState<string | null>('Typography');
  const [sort, setSort] = useState('Newest first');
  const [last, setLast] = useState('—');
  const actions: MenuItem[] = [
    { kind: 'heading', label: 'Entry' },
    { label: 'Open source', shortcut: '⌘O', onSelect: () => setLast('Open source') },
    { label: 'Edit', shortcut: '⌘E', onSelect: () => setLast('Edit') },
    { label: 'Print', icon: pxInterfaceEssentialPrint, onSelect: () => setLast('Print') },
    { kind: 'separator' },
    { label: 'Export', disabled: true },
    { label: 'Remove…', icon: pxInterfaceEssentialBin, onSelect: () => setLast('Remove') },
  ];
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Select</p>
        <p className="cc-body-copy">A field-like button with a hard shadow that shows its value; it presses flat and opens a menu with the value checked. ↓ or Return opens, ↑ ↓ move, typing a letter jumps, Return chooses, Esc closes. The chosen row blinks twice.</p>
        <div className="cc-demo-row">
          <Select label="Main shelf" value={shelf} onChange={setShelf} options={shelves.map((name) => ({ value: name, label: name, icon: categoryIcon(name) }))} />
          <Select label="Sort" value={sort} onChange={setSort} options={['Newest first', 'Oldest first', 'Title A–Z', 'Most tagged'].map((value) => ({ value, label: value }))} />
          <Select label="Unavailable" value={null} onChange={() => undefined} options={[]} disabled placeholder="Unavailable" />
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Pop-up menu button</p>
        <div className="cc-demo-row" style={{ alignItems: 'flex-start', minHeight: 60 }}>
          <MenuButton items={actions} trigger={(props) => <button type="button" className="cc-button cc-button--secondary cc-button--icon" aria-label="Entry actions" {...props}><PixelIcon icon={pxContentFilesNote} /></button>} />
          <MenuButton items={actions} trigger={(props) => <button type="button" className="cc-button cc-button--secondary" {...props}>Actions <PixelIcon name="chevronDown" /></button>} />
          <span className="cc-field-hint">Last chosen: {last}</span>
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">The menu, open for reference</p>
        <div style={{ position: 'relative', height: 250 }}><Menu autoFocus={false} items={actions} onClose={() => undefined} initial={2} style={{ position: 'absolute', top: 0, left: 0, minWidth: 220 }} /></div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Property sheets */
export function SheetsDemo() {
  const [tab, setTab] = useState<'entry' | 'tags'>('entry');
  const [shelf, setShelf] = useState<string | null>('Typography');
  const [era, setEra] = useState('1960s');
  const [open, setOpen] = useState('tab');
  const [also, setAlso] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>(['lettering']);
  const [saved, setSaved] = useState('');
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Entry properties · a property sheet</p>
        <p className="cc-body-copy">Labelled rows in two columns (stacking on phones), tabs for pages, choice buttons, a select, group boxes with their title on the frame, an unavailable field, and actions on a rule with the framed default last.</p>
        <Tabs label="Entry properties" value={tab} onChange={setTab} tabs={[{ value: 'entry', label: 'Entry' }, { value: 'tags', label: 'Tags and shelves' }]}>
          {tab === 'entry' ? (
            <Sheet>
              <SheetRow label="Title" htmlFor="sheet-title"><Input id="sheet-title" defaultValue="Fonts In Use" /></SheetRow>
              <SheetRow label="Source" htmlFor="sheet-source" hint="Opens in a new tab."><Input id="sheet-source" defaultValue="https://fontsinuse.com" /></SheetRow>
              <SheetRow label="Catalog number" muted hint="Set by the catalog."><Input unavailable defaultValue="" aria-label="Catalog number" /></SheetRow>
              <SheetRow label="Main shelf"><Select label="Main shelf" value={shelf} onChange={setShelf} options={shelves.map((name) => ({ value: name, label: name, icon: categoryIcon(name) }))} /></SheetRow>
              <SheetRow label="Era"><ChoiceGroup label="Era" size="sm" value={era} onChange={setEra} options={['1950s', '1960s', '1970s', '1980s'].map((value) => ({ value, label: value }))} /></SheetRow>
              <SheetRow label="When opened"><RadioGroup name="sheet-open" label="When opened" value={open} onChange={setOpen} options={[{ value: 'tab', label: 'New tab' }, { value: 'here', label: 'This window' }]} /></SheetRow>
              <SheetActions><Button variant="ghost">Reset</Button><Button variant="secondary">Cancel</Button><Button framed onClick={() => setSaved('Saved.')}>Done</Button></SheetActions>
            </Sheet>
          ) : (
            <div className="cc-demo-stack">
              <GroupBox legend="Topics"><MultiChoice label="Topics" size="sm" values={topics} onChange={setTopics} options={['lettering', 'specimen', 'swiss', 'grid', 'print'].map((value) => ({ value, label: value }))} /></GroupBox>
              <GroupBox legend="Also on" dotted>
                <div className="cc-checks">{shelves.filter((name) => name !== shelf).map((name) => <Checkbox key={name} label={name} checked={also.includes(name)} onChange={() => setAlso((list) => list.includes(name) ? list.filter((current) => current !== name) : [...list, name])} />)}</div>
              </GroupBox>
            </div>
          )}
        </Tabs>
        {saved && <p className="cc-field-hint" role="status">{saved}</p>}
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use the sheet layout for editing one object’s properties; keep labels short and nouns.' },
        { kind: 'do', text: 'Mark fields the system sets as unavailable (dithered), not just disabled.' },
        { kind: 'do', text: 'End with actions on a rule: quiet ones first, the framed default (Done, Save) last.' },
      ]} />
    </div>
  );
}

/* ---------------------------------------------------------------- Patterns */
export function PatternsDemo() {
  const swatches: Array<[string, string, string]> = [
    ['--pattern-dither', '50% gray', 'Gray rules, pressed scroll tracks, strong texture'],
    ['--pattern-dither-light', 'Light gray', 'Unavailable fields, placeholders'],
    ['--pattern-desktop', 'Desktop', 'Large quiet surfaces behind windows or cards'],
    ['--pattern-rule-dotted', 'Dotted rule', 'Menu separators, soft dividers'],
  ];
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Patterns · tokens in styles.css</p>
        <p className="cc-body-copy">The retro texture of the system: grays drawn as 1-pixel dither patterns of the ink colour, as on monochrome screens. They follow light and dark mode. The only shadow is <code>--shadow-hard</code>: 2px, no blur, for menus, selects, dialogs and windows.</p>
        <div className="cc-pattern-grid">
          {swatches.map(([token, name, use]) => (
            <figure className="cc-pattern-cell" key={token}>
              <span className="cc-pattern-swatch" style={{ background: `var(${token})`, backgroundSize: token === '--pattern-rule-dotted' ? '2px 1px' : undefined }} />
              <figcaption><code>{token}</code><span>{name} — {use}</span></figcaption>
            </figure>
          ))}
          <figure className="cc-pattern-cell">
            <span className="cc-pattern-swatch cc-pattern-swatch--shadow" />
            <figcaption><code>--shadow-hard</code><span>The one shadow — overlays and windows</span></figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
