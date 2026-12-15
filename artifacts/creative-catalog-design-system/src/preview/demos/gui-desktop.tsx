import { useState, type CSSProperties } from 'react';
import { PixelIcon } from '../../components/ui/pixel-icon';
import { categoryIcon } from '../../components/ui/category-icon';
import {
  GuiAlert, GuiButton, GuiCheckbox, GuiChoices, GuiDesktopIcon, GuiInput, GuiList, GuiMenuBar, GuiMultiChoices,
  GuiPopupButton, GuiRow, GuiTabs, GuiWindow, type GuiListColumn, type GuiMenuItem,
} from '../../components/ui/gui';
import { pxInterfaceEssentialBin, pxDesignMagicWand, pxContentFilesFolderOpen, pxContentFilesNote } from '../../components/ui/pixel-icons';

type Entry = { id: string; title: string; shelf: string; host: string; era: string; added: string };

const entries: Entry[] = [
  { id: 'e1', title: 'Fonts In Use', shelf: 'Typography', host: 'fontsinuse.com', era: '1960s', added: '14 Dec' },
  { id: 'e2', title: 'Letterform Archive', shelf: 'Typography', host: 'letterformarchive.org', era: '1950s', added: '12 Dec' },
  { id: 'e3', title: 'Type Specimens', shelf: 'Typography', host: 'typespecimens.xyz', era: '1970s', added: '9 Dec' },
  { id: 'e4', title: 'Swiss Posters', shelf: 'Posters', host: 'swissposters.ch', era: '1960s', added: '11 Dec' },
  { id: 'e5', title: 'Polish Film Posters', shelf: 'Posters', host: 'polishposter.com', era: '1970s', added: '8 Dec' },
  { id: 'e6', title: 'Record Sleeves', shelf: 'Music', host: 'discogs.com', era: '1980s', added: '13 Dec' },
  { id: 'e7', title: 'Museum of American Packaging', shelf: 'Packaging', host: 'flickr.com', era: '1950s', added: '10 Dec' },
  { id: 'e8', title: 'Title Sequences', shelf: 'Moving Image', host: 'artofthetitle.com', era: '1960s', added: '7 Dec' },
];
const shelves = ['Typography', 'Posters', 'Music', 'Packaging', 'Moving Image'];
const eras = ['1950s', '1960s', '1970s', '1980s'] as const;
const tagOptions = ['lettering', 'specimen', 'swiss', 'grid', 'vintage', 'print'] as const;

type Win = { id: string; kind: 'shelf' | 'sheet' | 'alert'; shelf?: string; entryId?: string };

export function GuiDesktopDemo() {
  const [windows, setWindows] = useState<Win[]>([
    { id: 'shelf:Typography', kind: 'shelf', shelf: 'Typography' },
    { id: 'sheet:e1', kind: 'sheet', entryId: 'e1' },
  ]);
  const [selectedIcons, setSelectedIcons] = useState<string[]>(['Typography']);
  const [selectedRow, setSelectedRow] = useState<string | null>('e1');
  const [view, setView] = useState<'Images' | 'Grid' | 'List'>('List');
  const [removed, setRemoved] = useState<string[]>([]);

  const front = windows[windows.length - 1]?.id;
  const raise = (id: string) => setWindows((list) => [...list.filter((win) => win.id !== id), list.find((win) => win.id === id)!]);
  const openWindow = (win: Win) => setWindows((list) => [...list.filter((current) => current.id !== win.id), win]);
  const closeWindow = (id: string) => setWindows((list) => list.filter((win) => win.id !== id));
  const live = entries.filter((entry) => !removed.includes(entry.id));
  const selectedEntry = live.find((entry) => entry.id === selectedRow);

  const catalogMenu: GuiMenuItem[] = [
    { label: 'Open', shortcut: '⌘O', disabled: !selectedEntry, onSelect: () => selectedEntry && openWindow({ id: `sheet:${selectedEntry.id}`, kind: 'sheet', entryId: selectedEntry.id }) },
    { label: 'Close window', shortcut: '⌘W', disabled: !front, onSelect: () => front && closeWindow(front) },
    { separator: true },
    { label: 'Remove entry…', shortcut: '⌘⌫', disabled: !selectedEntry, icon: pxInterfaceEssentialBin, onSelect: () => openWindow({ id: 'alert', kind: 'alert', entryId: selectedEntry?.id }) },
    { separator: true },
    { label: 'Restore removed', disabled: removed.length === 0, onSelect: () => setRemoved([]) },
  ];
  const menus = [
    { label: 'Catalog', icon: pxContentFilesFolderOpen, items: catalogMenu },
    { label: 'Edit', items: [
      { label: 'Undo', shortcut: '⌘Z', disabled: true }, { separator: true as const },
      { label: 'Cut', shortcut: '⌘X' }, { label: 'Copy', shortcut: '⌘C' }, { label: 'Paste', shortcut: '⌘V' }, { label: 'Select all', shortcut: '⌘A' },
    ] },
    { label: 'View', items: (['Images', 'Grid', 'List'] as const).map((option) => ({ label: `by ${option}`, checked: view === option, onSelect: () => setView(option) })) },
    { label: 'Shelves', items: shelves.map((shelf) => ({ label: shelf, icon: categoryIcon(shelf), onSelect: () => openWindow({ id: `shelf:${shelf}`, kind: 'shelf', shelf }) })) },
  ];

  const columns: GuiListColumn<Entry>[] = [
    { key: 'name', label: 'Name', width: '46%', render: (entry) => <><PixelIcon icon={categoryIcon(entry.shelf)} /><span>{entry.title}</span></> },
    { key: 'host', label: 'Source', render: (entry) => entry.host },
    { key: 'era', label: 'Era', numeric: true, width: '12%', render: (entry) => entry.era },
    { key: 'added', label: 'Added', numeric: true, width: '14%', render: (entry) => entry.added },
  ];

  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Desktop · a working scene</p>
        <p className="cc-body-copy">
          Click a shelf icon to select it and double-click (or press Enter) to open its window. Click a window to bring it to the front:
          only the front window keeps its black title tab and boxes. Double-click an entry to open its property sheet. The menus work from the
          pointer and the keyboard; a chosen item blinks before its menu closes.
        </p>
      </section>
      <div className="gui cc-gui-scene">
        <GuiMenuBar menus={menus} end={<span>{live.length} entries</span>} />
        <div className="gui-desktop cc-gui-desk">
          <div className="cc-gui-windows">
            {windows.map((win, index) => {
              const active = win.id === front;
              const style = { zIndex: index + 1 };
              if (win.kind === 'shelf' && win.shelf) {
                const rows = live.filter((entry) => entry.shelf === win.shelf);
                return (
                  <GuiWindow key={win.id} className="cc-gui-win cc-gui-win--list" style={{ ...style, left: 24 + index * 8, top: 18 + index * 8 }}
                    title={win.shelf} icon={categoryIcon(win.shelf)} active={active} onActivate={() => raise(win.id)}
                    onClose={() => closeWindow(win.id)} collapsible
                    commands={<><GuiButton small onClick={() => closeWindow(win.id)}>Close</GuiButton><GuiButton small onClick={() => setSelectedRow(null)}>Redisplay</GuiButton><GuiPopupButton small iconOnly icon={pxContentFilesNote} label="Window menu" items={[{ label: 'Show sizes' }, { label: 'Sort by name', checked: true }, { label: 'Sort by date' }]} /></>}
                    footer={<span>{rows.length} item{rows.length === 1 ? '' : 's'} · by {view.toLowerCase()}</span>} bodyClassName="gui-scroll cc-gui-list-body">
                    <GuiList label={`${win.shelf} entries`} columns={columns} rows={rows} rowKey={(entry) => entry.id} selected={selectedRow}
                      onSelect={setSelectedRow} onOpen={(entry) => openWindow({ id: `sheet:${entry.id}`, kind: 'sheet', entryId: entry.id })} />
                  </GuiWindow>
                );
              }
              if (win.kind === 'sheet') {
                const entry = entries.find((candidate) => candidate.id === win.entryId);
                if (!entry) return null;
                return <EntrySheet key={win.id} entry={entry} active={active} style={{ ...style, left: 300 + (index % 3) * 10, top: 70 + (index % 3) * 10 }}
                  onActivate={() => raise(win.id)} onClose={() => closeWindow(win.id)} />;
              }
              const entry = entries.find((candidate) => candidate.id === win.entryId);
              return (
                <div key={win.id} className="cc-gui-alert-wrap" style={style}>
                  <GuiAlert icon={pxInterfaceEssentialBin} title={`Remove “${entry?.title ?? ''}” from the catalog?`}
                    actions={<><GuiButton onClick={() => closeWindow(win.id)}>Cancel</GuiButton>
                      <GuiButton isDefault autoFocus onClick={() => { if (entry) setRemoved((list) => [...list, entry.id]); setSelectedRow(null); setWindows((list) => list.filter((current) => current.id !== win.id && current.id !== `sheet:${entry?.id}`)); }}>Remove</GuiButton></>}>
                    It goes to the wastebasket. Use Catalog › Restore removed to bring it back.
                  </GuiAlert>
                </div>
              );
            })}
          </div>
          <div className="gui-desktop-icons cc-gui-icons">
            {shelves.map((shelf) => (
              <GuiDesktopIcon key={shelf} icon={categoryIcon(shelf)} label={shelf} selected={selectedIcons.includes(shelf)}
                open={windows.some((win) => win.id === `shelf:${shelf}`)}
                onSelect={(additive) => setSelectedIcons((list) => (additive ? (list.includes(shelf) ? list.filter((name) => name !== shelf) : [...list, shelf]) : [shelf]))}
                onOpen={() => openWindow({ id: `shelf:${shelf}`, kind: 'shelf', shelf })} />
            ))}
            <GuiDesktopIcon icon={pxDesignMagicWand} label="Add to catalog" selected={selectedIcons.includes('add')} onSelect={() => setSelectedIcons(['add'])} />
            <GuiDesktopIcon icon={pxInterfaceEssentialBin} label={removed.length ? `Wastebasket (${removed.length})` : 'Wastebasket'} selected={selectedIcons.includes('bin')} onSelect={() => setSelectedIcons(['bin'])}
              onOpen={() => setRemoved([])} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EntrySheet({ entry, active, style, onActivate, onClose }: { entry: Entry; active: boolean; style: CSSProperties; onActivate: () => void; onClose: () => void }) {
  const [tab, setTab] = useState<'entry' | 'tags' | 'shelves'>('entry');
  const [title, setTitle] = useState(entry.title);
  const [era, setEra] = useState<string>(entry.era);
  const [shelf, setShelf] = useState(entry.shelf);
  const [tags, setTags] = useState<string[]>(['lettering', 'vintage']);
  const [also, setAlso] = useState<string[]>([]);
  const reset = () => { setTitle(entry.title); setEra(entry.era); setShelf(entry.shelf); setTags(['lettering', 'vintage']); setAlso([]); };
  const id = `sheet-${entry.id}`;
  return (
    <GuiWindow className="cc-gui-win cc-gui-win--sheet" style={style} title="Entry Properties" icon={categoryIcon(shelf)} active={active} onActivate={onActivate}
      commands={<><GuiButton small isDefault onClick={onClose}>Done</GuiButton><GuiButton small onClick={onClose}>Cancel</GuiButton><GuiButton small onClick={reset}>Defaults</GuiButton><GuiButton small onClick={reset}>Reset</GuiButton></>}>
      <GuiTabs label="Property pages" value={tab} onChange={setTab} tabs={[{ value: 'entry', label: 'Entry Properties' }, { value: 'tags', label: 'Tags' }, { value: 'shelves', label: 'Shelves' }]}>
        {tab === 'entry' && (
          <div className="gui-sheet">
            <GuiRow label="Title" htmlFor={`${id}-title`}><GuiInput id={`${id}-title`} value={title} onChange={(event) => setTitle(event.target.value)} /></GuiRow>
            <GuiRow label="Source"><GuiInput value={entry.host} readOnly aria-label="Source" /></GuiRow>
            <GuiRow label="Catalog number" muted><GuiInput unavailable value="" aria-label="Catalog number (set by the catalog)" /></GuiRow>
            <GuiRow label="Main shelf">
              <span className="cc-gui-inline"><GuiInput value={shelf} readOnly aria-label="Main shelf" style={{ maxWidth: 170 }} />
                <GuiPopupButton small iconOnly icon={pxContentFilesNote} label="Choose main shelf" items={shelves.map((name) => ({ label: name, checked: name === shelf, onSelect: () => setShelf(name) }))} /></span>
            </GuiRow>
            <GuiRow label="Era"><GuiChoices label="Era" value={era} onChange={setEra} options={eras.map((value) => ({ value, label: value }))} /></GuiRow>
            <GuiRow label="When opening"><GuiChoices label="When opening" value="tab" onChange={() => undefined} options={[{ value: 'tab', label: 'New tab' }, { value: 'here', label: 'This window' }, { value: 'preview', label: 'Preview', disabled: true }]} /></GuiRow>
          </div>
        )}
        {tab === 'tags' && (
          <div className="gui-sheet">
            <GuiRow label="Topics"><GuiMultiChoices label="Topics" values={tags} onChange={setTags} options={tagOptions.map((value) => ({ value, label: value }))} /></GuiRow>
          </div>
        )}
        {tab === 'shelves' && (
          <div className="gui-sheet">
            <GuiRow label="Also on">
              <div className="cc-gui-checks">
                {shelves.filter((name) => name !== shelf).map((name) => (
                  <GuiCheckbox key={name} label={name} checked={also.includes(name)} onChange={() => setAlso((list) => (list.includes(name) ? list.filter((current) => current !== name) : [...list, name]))} />
                ))}
              </div>
            </GuiRow>
          </div>
        )}
      </GuiTabs>
    </GuiWindow>
  );
}
