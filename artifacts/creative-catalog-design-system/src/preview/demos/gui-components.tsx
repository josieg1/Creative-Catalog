import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  zoomRects, GuiAlert, GuiButton, GuiCheckbox, GuiChoices, GuiInput, GuiMenu, GuiMenuBar, GuiMultiChoices, GuiPopupButton, GuiRadio, GuiRow, GuiTabs, GuiWindow,
  type GuiMenuItem,
} from '../../components/ui/gui';
import { categoryIcon } from '../../components/ui/category-icon';
import { pxContentFilesFolderOpen, pxContentFilesNote, pxInterfaceEssentialAlertTriangle1, pxInterfaceEssentialBin, pxInterfaceEssentialPrint } from '../../components/ui/pixel-icons';

const Intro = ({ eyebrow, children }: { eyebrow: string; children: ReactNode }) => (
  <section className="cc-demo-panel"><p className="cc-eyebrow">{eyebrow}</p><p className="cc-body-copy">{children}</p></section>
);

/* ---------------------------------------------------------------- Windows */
export function GuiWindowsDemo() {
  const [front, setFront] = useState<'a' | 'b'>('a');
  const [open, setOpen] = useState({ a: true, b: true });
  return (
    <div className="cc-demo-stack">
      <Intro eyebrow="Windows">
        A window has a labelled title tab (Xerox). The front window's tab is filled black, with a heavier rule under the title bar
        and live close, zoom and collapse boxes. Behind windows go flat and gray and hide their boxes and commands. Click a window to bring it forward; the
        collapse box rolls it up to its title bar. Boxes and commands invert while pressed.
      </Intro>
      <div className="gui gui-desktop cc-gui-stage">
        {open.a && (
          <GuiWindow title="My Documents" icon={pxContentFilesFolderOpen} active={front === 'a'} onActivate={() => setFront('a')}
            onClose={() => setOpen((value) => ({ ...value, a: false }))} onZoom={() => undefined} collapsible className="cc-gui-win" style={{ left: 24, top: 20, width: 380, zIndex: front === 'a' ? 2 : 1 }}
            commands={<><GuiButton small>Close</GuiButton><GuiButton small>Redisplay</GuiButton></>} footer={<span>4 items · 2.1 MB</span>}>
            <div style={{ padding: 14 }} className="gui-hint">Front window: black title tab; boxes and commands are live.</div>
          </GuiWindow>
        )}
        {open.b && (
          <GuiWindow title="Typography" icon={categoryIcon('Typography')} active={front === 'b'} onActivate={() => setFront('b')}
            onClose={() => setOpen((value) => ({ ...value, b: false }))} collapsible className="cc-gui-win" style={{ left: 240, top: 110, width: 360, zIndex: front === 'b' ? 2 : 1 }}>
            <div style={{ padding: 14 }} className="gui-hint">Click me to bring me forward.</div>
          </GuiWindow>
        )}
        {(!open.a || !open.b) && <div className="cc-gui-reopen"><GuiButton onClick={() => setOpen({ a: true, b: true })}>Reopen windows</GuiButton></div>}
      </div>
      <Intro eyebrow="Opening a window · zoom, veil, close box">
        A window zooms out of what opened it: dotted outlines step from the button to the window (zoomRects, six 24ms steps, none
        with reduced motion). A modal window sits on a see-through dither veil (.gui-veil), not a dark tint. Its close box shows
        its × on hover, focus and touch screens, and has a 48px touch target. Closing returns focus to the button. The site's Add
        window is built this way.
      </Intro>
      <ZoomDemo />
    </div>
  );
}

function ZoomDemo() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const win = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = win.current;
    if (!open || !node || !button.current) return;
    node.style.opacity = '0';
    void zoomRects(button.current.getBoundingClientRect(), node.getBoundingClientRect()).then(() => { node.style.opacity = ''; node.querySelector<HTMLElement>('.gui-input')?.focus(); });
  }, [open]);
  const close = () => { setOpen(false); button.current?.focus(); };
  return (
    <div className="gui gui-desktop cc-gui-stage cc-gui-stage--zoom">
      <div className="cc-gui-zoom-launch">
        <button ref={button} type="button" className="gui-button gui-button--default" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Add…</button>
      </div>
      {open && (
        <div className="gui-veil cc-gui-zoom-veil" onPointerDown={(event) => { if (event.target === event.currentTarget) close(); }} onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>
          <div ref={win} role="dialog" aria-modal="true" aria-label="Add to the catalog" className="cc-gui-zoom-window">
            <GuiWindow title="Add to the catalog" icon={pxContentFilesNote} onClose={close} footer={<span>Step 1 of 2 · Paste a link</span>}>
              <div className="cc-gui-zoom-body">
                <div className="gui-sheet"><GuiRow label="Link" htmlFor="zoom-link"><GuiInput id="zoom-link" placeholder="https://…" /></GuiRow></div>
                <div className="cc-gui-zoom-actions"><GuiButton onClick={close}>Cancel</GuiButton><GuiButton isDefault onClick={close}>Continue</GuiButton></div>
              </div>
            </GuiWindow>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Menus */
export function GuiMenusDemo() {
  const [last, setLast] = useState('—');
  const [wrap, setWrap] = useState(true);
  const pick = (label: string) => () => setLast(label);
  const fileItems: GuiMenuItem[] = [
    { label: 'New entry', shortcut: '⌘N', onSelect: pick('New entry') }, { label: 'Open', shortcut: '⌘O', onSelect: pick('Open') },
    { separator: true }, { label: 'Print…', shortcut: '⌘P', icon: pxInterfaceEssentialPrint, onSelect: pick('Print') },
    { label: 'Export', disabled: true }, { separator: true }, { label: 'Move to wastebasket', icon: pxInterfaceEssentialBin, onSelect: pick('Move to wastebasket') },
  ];
  return (
    <div className="cc-demo-stack">
      <Intro eyebrow="Menus">
        Press on a menu title to open it; while one is open, pointing at another title opens that one. Rows track the pointer with a black
        bar; gray rows are unavailable; dotted lines separate groups. The chosen row blinks twice before the menu closes. Keyboard: ↓ opens,
        ↑ ↓ move, ← → switch menus, Return chooses, Esc closes.
      </Intro>
      <div className="gui cc-gui-menu-stage">
        <GuiMenuBar end={<span>Last chosen: {last}</span>} menus={[
          { label: 'Catalog', icon: pxContentFilesFolderOpen, items: fileItems },
          { label: 'Edit', items: [{ label: 'Undo', shortcut: '⌘Z', disabled: true }, { separator: true }, { label: 'Cut', shortcut: '⌘X', onSelect: pick('Cut') }, { label: 'Copy', shortcut: '⌘C', onSelect: pick('Copy') }, { label: 'Paste', shortcut: '⌘V', onSelect: pick('Paste') }] },
          { label: 'View', items: [{ label: 'Wrap titles', checked: wrap, onSelect: () => { setWrap(!wrap); setLast('Wrap titles'); } }, { label: 'Show sizes', checked: false, onSelect: pick('Show sizes') }] },
        ]} />
        <div className="cc-gui-menu-row">
          <div>
            <p className="gui-hint">A pop-up menu button (Xerox ☰):</p>
            <GuiPopupButton label="Window menu" iconOnly icon={pxContentFilesNote} items={fileItems} />
          </div>
          <div>
            <p className="gui-hint">A menu, always open (for reference):</p>
            <div style={{ position: 'relative', height: 190 }}>
              <GuiMenu labelledBy="static-menu" autoFocus={false} items={fileItems} onClose={() => undefined} style={{ position: 'absolute', top: 0, left: 0 }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Controls and property sheets */
export function GuiControlsDemo() {
  const [tab, setTab] = useState<'icon' | 'dbms' | 'list'>('icon');
  const [font, setFont] = useState('default');
  const [after, setAfter] = useState('erase');
  const [topics, setTopics] = useState<string[]>(['type', 'print']);
  const [radio, setRadio] = useState('grid');
  return (
    <div className="cc-demo-stack">
      <Intro eyebrow="Controls and property sheets">
        Xerox property sheets lay out labelled rows. Choice buttons pick one option of a set and fill it black; tabs work the same way for
        pages. Fields are 1px boxes with a block caret; an unavailable field is dithered gray. Buttons invert while pressed; the default
        button carries a heavier frame. Arrow keys move within choice groups and tabs.
      </Intro>
      <div className="gui cc-gui-pad">
        <GuiWindow title="Icon Properties" active className="cc-gui-win--static" commands={<><GuiButton small isDefault>Done</GuiButton><GuiButton small>Cancel</GuiButton><GuiButton small>Defaults</GuiButton><GuiButton small>Reset</GuiButton></>}>
          <GuiTabs label="Property pages" value={tab} onChange={setTab} tabs={[{ value: 'icon', label: 'Icon Properties' }, { value: 'dbms', label: 'DBMS Properties' }, { value: 'list', label: 'Command List Properties' }]}>
            <div className="gui-sheet">
              <GuiRow label="Icon label" htmlFor="ctl-label"><GuiInput id="ctl-label" defaultValue="Blank Database Access Icon" /></GuiRow>
              <GuiRow label="Database type" muted><GuiInput unavailable aria-label="Database type (unavailable)" /></GuiRow>
              <GuiRow label="Logon name" htmlFor="ctl-logon"><GuiInput id="ctl-logon" /></GuiRow>
              <GuiRow label="After logon"><GuiChoices label="After logon" value={after} onChange={setAfter} options={[{ value: 'erase', label: 'Erase logon name and password' }, { value: 'keep', label: 'Keep' }]} /></GuiRow>
              <GuiRow label="Window font"><GuiChoices label="Window font" value={font} onChange={setFont} options={[{ value: 'default', label: 'Default' }, { value: 't8', label: 'Terminal 8' }, { value: 't12', label: 'Terminal 12' }, { value: 'mono', label: 'Mono', disabled: true }]} /></GuiRow>
              <GuiRow label="Topics"><GuiMultiChoices label="Topics" values={topics} onChange={setTopics} options={[{ value: 'type', label: 'type' }, { value: 'print', label: 'print' }, { value: 'swiss', label: 'swiss' }, { value: 'grid', label: 'grid' }]} /></GuiRow>
              <GuiRow label="Options"><div className="cc-gui-checks"><GuiCheckbox label="Show sizes" defaultChecked /><GuiCheckbox label="Wrap titles" /><GuiCheckbox label="Unavailable" disabled /></div></GuiRow>
              <GuiRow label="Layout"><div className="cc-gui-checks">{['grid', 'list', 'images'].map((value) => <GuiRadio key={value} name="ctl-layout" label={value} checked={radio === value} onChange={() => setRadio(value)} />)}<GuiRadio name="ctl-layout" label="slides" disabled /></div></GuiRow>
            </div>
          </GuiTabs>
        </GuiWindow>
        <div className="cc-gui-buttons">
          <GuiButton isDefault>Default</GuiButton><GuiButton>Button</GuiButton><GuiButton aria-pressed="true">Pressed</GuiButton>
          <GuiButton disabled>Unavailable</GuiButton><GuiButton small>Small</GuiButton><GuiButton iconOnly icon={pxInterfaceEssentialPrint} aria-label="Print" />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Alerts and scrolling */
export function GuiAlertsDemo() {
  const [answer, setAnswer] = useState('');
  return (
    <div className="cc-demo-stack">
      <Intro eyebrow="Alerts and scrolling">
        Alerts have the System 7 double frame, an icon, the message and buttons on the right; the default button is framed and answers
        Return. Scroll areas get dithered tracks and boxed thumbs that invert while dragged.
      </Intro>
      <div className="gui cc-gui-pad cc-gui-two">
        <div>
          <GuiAlert role="dialog" icon={pxInterfaceEssentialAlertTriangle1} title="Empty the wastebasket?"
            actions={<><GuiButton onClick={() => setAnswer('Cancel')}>Cancel</GuiButton><GuiButton isDefault onClick={() => setAnswer('Empty')}>Empty</GuiButton></>}>
            It holds 3 entries. You can't undo this.
          </GuiAlert>
          <p className="gui-hint" style={{ marginTop: 10 }}>{answer ? `You chose: ${answer}` : 'Choose a button.'}</p>
        </div>
        <GuiWindow title="Long list" active className="cc-gui-win--static" bodyClassName="gui-scroll cc-gui-scrollbox">
          <ol className="cc-gui-lines">{Array.from({ length: 40 }, (_, index) => <li key={index}>Entry {String(index + 1).padStart(2, '0')}</li>)}</ol>
        </GuiWindow>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Interaction states */
export function GuiStatesDemo() {
  const rows: Array<[string, string, ReactNode]> = [
    ['Rest', 'Paper fill, 1px ink rule.', <GuiButton key="r">Button</GuiButton>],
    ['Hover', 'Nothing changes on controls. Only menu rows and list rows follow the pointer.', <GuiButton key="h">Button</GuiButton>],
    ['Pressed', 'Inverted while the pointer, Space or Return is down.', <GuiButton key="p" aria-pressed="true">Button</GuiButton>],
    ['Selected', 'Stays inverted: chosen choice buttons, tabs, list rows, desktop icons.', <GuiChoices key="s" label="Selected" value="a" onChange={() => undefined} options={[{ value: 'a', label: 'Chosen' }, { value: 'b', label: 'Other' }]} />],
    ['Focus', '1px dotted rectangle just inside the control.', <GuiButton key="f" className="cc-gui-show-focus">Button</GuiButton>],
    ['Default', 'A heavier frame; answers Return.', <GuiButton key="d" isDefault>Done</GuiButton>],
    ['Unavailable', 'Dotted rule, dithered gray; does not react.', <GuiButton key="u" disabled>Button</GuiButton>],
    ['Front window', 'Black title tab, heavier rule, live boxes and commands. Windows behind go flat and gray.', <span key="w" className="gui-hint">see Windows</span>],
    ['Choosing', 'The chosen menu row blinks twice before the menu closes.', <span key="c" className="gui-hint">see Menus</span>],
  ];
  return (
    <div className="cc-demo-stack">
      <Intro eyebrow="Interaction states · classic GUI">
        The desktop layer reacts the way classic desktop GUIs did: on press and on selection, not on hover. States switch instantly.
      </Intro>
      <div className="gui cc-gui-pad">
        <table className="gui-list cc-gui-states">
          <thead><tr><th>State</th><th>How it looks</th><th>Example</th></tr></thead>
          <tbody>{rows.map(([state, text, example]) => <tr key={state}><td>{state}</td><td style={{ whiteSpace: 'normal' }}>{text}</td><td>{example}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
