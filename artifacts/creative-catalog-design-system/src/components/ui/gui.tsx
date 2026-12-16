/**
 * Desktop GUI components: the classic, Xerox-led desktop layer of the Creative Catalog design system.
 * Styles live in ../../gui.css (import "@workspace/creative-catalog-design-system/gui.css" after
 * styles.css). Wrap a GUI area in an element with the `gui` class so the classic focus and
 * no-transition rules apply.
 *
 * Every component follows the classic interaction grammar: nothing reacts to hover except menus and
 * list rows; controls invert while pressed; a selection stays black; focus is a dotted rectangle;
 * disabled controls go to a dithered gray; a chosen menu item blinks before its menu closes.
 * Keyboard: arrows move within menus, choice groups, tabs and lists; Enter/Space activate;
 * Escape closes menus; Home/End jump to the ends.
 */
import {
  useCallback, useEffect, useId, useMemo, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject,
} from 'react';
import { PixelIcon } from './pixel-icon';

const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(' ');
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** An icon from the pixel library (`pxSomething`) or nothing. */
type IconBody = string | undefined;
const Icon = ({ icon, className }: { icon: IconBody; className?: string }) => (icon ? <PixelIcon icon={icon} className={className} /> : null);

/* ---------------------------------------------------------------- Buttons */

type GuiButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The default button: a heavier frame, answers Enter in an alert or sheet. */
  isDefault?: boolean;
  small?: boolean;
  icon?: IconBody;
  /** Icon only: give `aria-label`. */
  iconOnly?: boolean;
};

export function GuiButton({ isDefault, small, icon, iconOnly, className, children, type = 'button', ...rest }: GuiButtonProps) {
  return (
    <button type={type} className={cx('gui-button', isDefault && 'gui-button--default', small && 'gui-button--small', iconOnly && 'gui-button--icon', className)} {...rest}>
      <Icon icon={icon} />
      {!iconOnly && children}
    </button>
  );
}

/* ---------------------------------------------------------------- Windows */

type GuiWindowProps = {
  title: ReactNode;
  icon?: IconBody;
  /** The frontmost window has a black title tab, a heavier rule and live boxes; others are flat and gray. */
  active?: boolean;
  onActivate?: () => void;
  /** Shows the close box. */
  onClose?: () => void;
  /** Shows the zoom box. */
  onZoom?: () => void;
  /** Shows the collapse box (rolls the window up to its title bar). */
  collapsible?: boolean;
  /** Command buttons in the title bar (Xerox: Close, Redisplay, Done …). */
  commands?: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
};

export function GuiWindow({
  title, icon, active = true, onActivate, onClose, onZoom, collapsible, commands, footer, bodyClassName, className, style, children,
}: GuiWindowProps) {
  const [collapsed, setCollapsed] = useState(false);
  const titleId = useId();
  return (
    <section
      className={cx('gui-window', className)} style={style} aria-labelledby={titleId}
      data-active={active ? 'true' : 'false'} data-collapsed={collapsed ? 'true' : 'false'}
      onPointerDown={() => { if (!active) onActivate?.(); }}
      onFocus={() => { if (!active) onActivate?.(); }}
    >
      <header className="gui-titlebar">
        {onClose && <button type="button" className="gui-box gui-box--close" aria-label="Close window" onClick={onClose} />}
        <span className="gui-title" id={titleId}><Icon icon={icon} /><span>{title}</span></span>
        <span className="gui-titlebar-spacer" />
        {commands && <span className="gui-commands">{commands}</span>}
        {onZoom && <button type="button" className="gui-box gui-box--zoom" aria-label="Zoom window" onClick={onZoom} />}
        {collapsible && (
          <button type="button" className="gui-box gui-box--collapse" aria-label={collapsed ? 'Expand window' : 'Collapse window'}
            aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)} />
        )}
      </header>
      <div className={cx('gui-window-body', bodyClassName)}>{children}</div>
      {footer && <footer className="gui-window-footer">{footer}</footer>}
    </section>
  );
}

/* ---------------------------------------------------------------- Zoom rectangles */

type RectLike = { left: number; top: number; width: number; height: number };

/**
 * The classic window "zoom": dotted outlines step from where something was opened (a button, an
 * icon) to where its window appears, a few at a time, then vanish. Six steps of 24ms, no easing.
 * Resolves at once when the user prefers reduced motion. Call it as the window opens, with the
 * window hidden (opacity 0) until it resolves.
 */
export function zoomRects(from: RectLike, to: RectLike, { steps = 6, stepMs = 24, trail = 3 } = {}): Promise<void> {
  if (typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  const frames = Array.from({ length: steps }, (_, index) => {
    const t = (index + 1) / steps;
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);
    return { left: lerp(from.left, to.left), top: lerp(from.top, to.top), width: lerp(from.width, to.width), height: lerp(from.height, to.height) };
  });
  const drawn: HTMLElement[] = [];
  return new Promise((resolve) => {
    let index = 0;
    const tick = () => {
      if (index < frames.length) {
        const frame = frames[index];
        const rect = document.createElement('div');
        rect.className = 'gui-zoom-rect';
        rect.setAttribute('aria-hidden', 'true');
        Object.assign(rect.style, { left: `${frame.left}px`, top: `${frame.top}px`, width: `${frame.width}px`, height: `${frame.height}px` });
        document.body.appendChild(rect);
        drawn.push(rect);
        if (drawn.length > trail) drawn.shift()?.remove();
        index += 1;
        window.setTimeout(tick, stepMs);
        return;
      }
      drawn.forEach((rect) => rect.remove());
      resolve();
    };
    tick();
  });
}

/* ---------------------------------------------------------------- Menus */

export type GuiMenuItem =
  | { separator: true }
  | { separator?: false; label: string; shortcut?: string; disabled?: boolean; checked?: boolean; icon?: IconBody; onSelect?: () => void };

const isChoosable = (item: GuiMenuItem): item is Extract<GuiMenuItem, { label: string }> => !item.separator && !item.disabled;

type GuiMenuProps = {
  items: GuiMenuItem[];
  onClose: (reason: 'chosen' | 'escape' | 'tab') => void;
  /** Left/Right arrows, for switching menus in a menu bar. */
  onNeighbour?: (direction: -1 | 1) => void;
  /** Highlight the first item on open (when opened from the keyboard). */
  highlightFirst?: boolean;
  labelledBy?: string;
  style?: CSSProperties;
  /** Take keyboard focus on open (default). Off for a menu shown open for reference. */
  autoFocus?: boolean;
};

/** A pull-down or pop-up menu. Rows track the pointer; the chosen row blinks twice, then the menu closes. */
export function GuiMenu({ items, onClose, onNeighbour, highlightFirst, labelledBy, style, autoFocus = true }: GuiMenuProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const firstChoosable = items.findIndex(isChoosable);
  const [highlighted, setHighlighted] = useState(highlightFirst ? firstChoosable : -1);
  const [blinking, setBlinking] = useState<number | null>(null);

  useEffect(() => { if (autoFocus) listRef.current?.focus({ preventScroll: true }); }, [autoFocus]);

  const move = (direction: 1 | -1, from = highlighted) => {
    for (let step = 1; step <= items.length; step += 1) {
      const index = (from + direction * step + items.length * 2) % items.length;
      if (isChoosable(items[index])) { setHighlighted(index); return; }
    }
  };

  const choose = (index: number) => {
    const item = items[index];
    if (!item || !isChoosable(item) || blinking !== null) return;
    const finish = () => { onClose('chosen'); item.onSelect?.(); };
    if (reducedMotion()) { finish(); return; }
    // Classic confirmation: the row blinks off-on twice before the menu goes away.
    setHighlighted(index);
    let ticks = 0;
    setBlinking(index);
    const timer = window.setInterval(() => {
      ticks += 1;
      setBlinking(ticks % 2 === 1 ? index : -1);
      if (ticks >= 4) { window.clearInterval(timer); finish(); }
    }, 60);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    switch (event.key) {
      case 'ArrowDown': event.preventDefault(); move(1); break;
      case 'ArrowUp': event.preventDefault(); move(-1, highlighted === -1 ? items.length : highlighted); break;
      case 'Home': event.preventDefault(); move(1, -1); break;
      case 'End': event.preventDefault(); move(-1, items.length); break;
      case 'Enter': case ' ': event.preventDefault(); if (highlighted >= 0) choose(highlighted); break;
      case 'Escape': event.preventDefault(); onClose('escape'); break;
      case 'Tab': onClose('tab'); break;
      case 'ArrowRight': if (onNeighbour) { event.preventDefault(); onNeighbour(1); } break;
      case 'ArrowLeft': if (onNeighbour) { event.preventDefault(); onNeighbour(-1); } break;
      default: break;
    }
  };

  return (
    <ul ref={listRef} className="gui-menu" role="menu" tabIndex={-1} aria-labelledby={labelledBy} style={style}
      aria-activedescendant={highlighted >= 0 ? `${labelledBy ?? 'menu'}-item-${highlighted}` : undefined}
      onKeyDown={onKeyDown} onPointerLeave={() => { if (blinking === null) setHighlighted(-1); }}>
      {items.map((item, index) => item.separator
        ? <li key={`sep-${index}`} role="separator" className="gui-menu-separator" />
        : (
          <li key={item.label} id={`${labelledBy ?? 'menu'}-item-${index}`}
            role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={item.checked}
            aria-disabled={item.disabled || undefined} className="gui-menu-item"
            data-highlighted={highlighted === index && !item.disabled ? 'true' : undefined}
            data-blink={blinking !== null && blinking !== index && highlighted === index ? 'true' : undefined}
            onPointerEnter={() => { if (blinking === null && !item.disabled) setHighlighted(index); }}
            onClick={() => choose(index)}>
            <span className="gui-menu-mark">{item.checked ? <PixelIcon name="check" /> : <Icon icon={item.icon} />}</span>
            <span className="gui-menu-label">{item.label}</span>
            {item.shortcut && <span className="gui-menu-key">{item.shortcut}</span>}
          </li>
        ))}
    </ul>
  );
}

/** Closes something when the pointer goes down outside `ref`. */
function useOutside(ref: RefObject<HTMLElement | null>, active: boolean, onOutside: () => void) {
  useEffect(() => {
    if (!active) return undefined;
    const handler = (event: PointerEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) onOutside(); };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [ref, active, onOutside]);
}

export type GuiMenuBarMenu = { label: string; icon?: IconBody; items: GuiMenuItem[] };

/** A menu bar. Click a title to open its menu; while one is open, pointing at another title opens that one. */
export function GuiMenuBar({ menus, end }: { menus: GuiMenuBarMenu[]; end?: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null);
  const [fromKeyboard, setFromKeyboard] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const titleRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const close = useCallback(() => setOpen(null), []);
  useOutside(barRef, open !== null, close);

  const openMenu = (index: number, keyboard: boolean) => { setFromKeyboard(keyboard); setOpen(index); };
  const titleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openMenu(index, true); }
    if (event.key === 'ArrowRight') { event.preventDefault(); titleRefs.current[(index + 1) % menus.length]?.focus(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); titleRefs.current[(index - 1 + menus.length) % menus.length]?.focus(); }
  };

  return (
    <div className="gui-menubar" role="menubar" ref={barRef}>
      {menus.map((menu, index) => {
        const id = `${baseId}-${index}`;
        const left = titleRefs.current[index]?.offsetLeft ?? 0;
        return (
          <div key={menu.label} style={{ display: 'contents' }}>
            <button type="button" id={id} ref={(node) => { titleRefs.current[index] = node; }} className="gui-menubar-title"
              role="menuitem" aria-haspopup="menu" aria-expanded={open === index}
              onPointerDown={(event) => { event.preventDefault(); if (open === index) close(); else openMenu(index, false); }}
              onPointerEnter={() => { if (open !== null && open !== index) openMenu(index, false); }}
              onKeyDown={(event) => titleKey(event, index)}>
              <Icon icon={menu.icon} />{menu.label}
            </button>
            {open === index && (
              <GuiMenu items={menu.items} labelledBy={id} highlightFirst={fromKeyboard} style={{ left, top: '100%' }}
                onNeighbour={(direction) => openMenu((index + direction + menus.length) % menus.length, true)}
                onClose={(reason) => { close(); if (reason !== 'tab') titleRefs.current[index]?.focus(); }} />
            )}
          </div>
        );
      })}
      {end && <div className="gui-menubar-end">{end}</div>}
    </div>
  );
}

/** A button that pops up a menu below it (Xerox's ☰ menu buttons, System 7 pop-up menus). */
export function GuiPopupButton({ items, label, icon, iconOnly, small }: { items: GuiMenuItem[]; label: string; icon?: IconBody; iconOnly?: boolean; small?: boolean }) {
  const [open, setOpen] = useState<null | 'pointer' | 'keyboard'>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(null), []);
  useOutside(wrapRef, open !== null, close);
  return (
    <span ref={wrapRef} style={{ position: 'relative', display: 'inline-flex' }}>
      <button ref={buttonRef} id={id} type="button" aria-haspopup="menu" aria-expanded={open !== null} aria-label={iconOnly ? label : undefined}
        className={cx('gui-button', small && 'gui-button--small', iconOnly && 'gui-button--icon')} aria-pressed={open !== null}
        onPointerDown={(event) => { event.preventDefault(); setOpen((value) => (value ? null : 'pointer')); }}
        onKeyDown={(event) => { if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen('keyboard'); } }}>
        <Icon icon={icon} />{!iconOnly && label}
      </button>
      {open && (
        <GuiMenu items={items} labelledBy={id} highlightFirst={open === 'keyboard'} style={{ top: 'calc(100% + 2px)', left: 0 }}
          onClose={(reason) => { close(); if (reason !== 'tab') buttonRef.current?.focus(); }} />
      )}
    </span>
  );
}

/* ---------------------------------------------------------------- Choice buttons and tabs */

export type GuiOption<T extends string> = { value: T; label: ReactNode; disabled?: boolean };

/** Arrow-key movement shared by choice groups and tabs (skips disabled options, wraps). */
function useRoving<T extends string>(options: GuiOption<T>[], value: T | undefined, onChange: (value: T) => void) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const current = Math.max(0, options.findIndex((option) => option.value === value));
    let next = -1;
    if (event.key in keys) {
      for (let step = 1; step <= options.length; step += 1) {
        const index = (current + keys[event.key] * step + options.length * 2) % options.length;
        if (!options[index].disabled) { next = index; break; }
      }
    } else if (event.key === 'Home') next = options.findIndex((option) => !option.disabled);
    else if (event.key === 'End') next = options.length - 1 - [...options].reverse().findIndex((option) => !option.disabled);
    if (next < 0) return;
    event.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return { refs, onKeyDown };
}

/** Xerox choice buttons: one option of a set, the chosen one filled black. */
export function GuiChoices<T extends string>({ options, value, onChange, label }: { options: GuiOption<T>[]; value: T; onChange: (value: T) => void; label: string }) {
  const { refs, onKeyDown } = useRoving(options, value, onChange);
  return (
    <div className="gui-choices" role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((option, index) => (
        <button key={option.value} ref={(node) => { refs.current[index] = node; }} type="button" role="radio" className="gui-choice"
          aria-checked={option.value === value} tabIndex={option.value === value ? 0 : -1} disabled={option.disabled}
          onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}

/** Xerox choice buttons, several at once: each toggles. */
export function GuiMultiChoices<T extends string>({ options, values, onChange, label }: { options: GuiOption<T>[]; values: T[]; onChange: (values: T[]) => void; label: string }) {
  return (
    <div className="gui-choices gui-choices--multi" role="group" aria-label={label}>
      {options.map((option) => {
        const on = values.includes(option.value);
        return (
          <button key={option.value} type="button" className="gui-choice" aria-pressed={on} aria-checked={on} disabled={option.disabled}
            onClick={() => onChange(on ? values.filter((current) => current !== option.value) : [...values, option.value])}>{option.label}</button>
        );
      })}
    </div>
  );
}

/** Property-sheet tabs ("Icon Properties | DBMS Properties"). */
export function GuiTabs<T extends string>({ tabs, value, onChange, label, children }: { tabs: GuiOption<T>[]; value: T; onChange: (value: T) => void; label: string; children: ReactNode }) {
  const { refs, onKeyDown } = useRoving(tabs, value, onChange);
  const baseId = useId();
  return (
    <>
      <div className="gui-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab, index) => (
          <button key={tab.value} ref={(node) => { refs.current[index] = node; }} type="button" role="tab" className="gui-choice"
            id={`${baseId}-tab-${tab.value}`} aria-controls={`${baseId}-panel`} aria-selected={tab.value === value}
            tabIndex={tab.value === value ? 0 : -1} disabled={tab.disabled} onClick={() => onChange(tab.value)}>{tab.label}</button>
        ))}
      </div>
      <div className="gui-tabpanel" role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${value}`}>{children}</div>
    </>
  );
}

/* ---------------------------------------------------------------- Fields */

/** A labelled row of a property sheet. Put rows inside `<div className="gui-sheet">`. */
export function GuiRow({ label, htmlFor, muted, children }: { label: ReactNode; htmlFor?: string; muted?: boolean; children: ReactNode }) {
  return (
    <>
      {htmlFor ? <label className={cx('gui-label', muted && 'gui-label--muted')} htmlFor={htmlFor}>{label}</label>
        : <span className={cx('gui-label', muted && 'gui-label--muted')}>{label}</span>}
      <div>{children}</div>
    </>
  );
}

export function GuiInput({ unavailable, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { unavailable?: boolean }) {
  return <input className={cx('gui-input', unavailable && 'gui-input--unavailable', className)} disabled={unavailable || rest.disabled} {...rest} />;
}

export function GuiCheckbox({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return <label className="gui-check"><input type="checkbox" {...rest} />{label}</label>;
}

export function GuiRadio({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return <label className="gui-check"><input type="radio" {...rest} />{label}</label>;
}

/* ---------------------------------------------------------------- Alerts */

/** A System 7 alert: double frame, icon, message, buttons on the right (the default one framed). */
export function GuiAlert({ icon, title, children, actions, role = 'alertdialog' }: { icon?: IconBody; title: ReactNode; children?: ReactNode; actions: ReactNode; role?: 'alertdialog' | 'dialog' | 'status' }) {
  const titleId = useId();
  return (
    <div className="gui-alert" role={role} aria-labelledby={titleId}>
      <span className="gui-alert-icon">{icon ? <PixelIcon icon={icon} /> : <PixelIcon name="info" />}</span>
      <div>
        <p className="gui-alert-title" id={titleId}>{title}</p>
        {children && <p className="gui-alert-text">{children}</p>}
      </div>
      <div className="gui-alert-actions">{actions}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- Desktop icons */

type GuiDesktopIconProps = {
  icon: string;
  label: string;
  selected?: boolean;
  /** An icon whose window is open shows a gray (dithered) tile, as on the Star and the Mac. */
  open?: boolean;
  onSelect?: (additive: boolean) => void;
  onOpen?: () => void;
};

/** A desktop icon: click selects (Shift/⌘ adds), double-click or Enter opens. */
export function GuiDesktopIcon({ icon, label, selected, open, onSelect, onOpen }: GuiDesktopIconProps) {
  return (
    <button type="button" className={cx('gui-icon', open && 'gui-icon--open')} aria-pressed={selected} aria-label={`${label}${open ? ' (open)' : ''}`}
      onPointerDown={(event) => onSelect?.(event.shiftKey || event.metaKey)}
      onDoubleClick={() => onOpen?.()}
      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onOpen?.(); } if (event.key === ' ') { event.preventDefault(); onSelect?.(false); } }}>
      <span className="gui-icon-tile"><PixelIcon icon={icon} /></span>
      <span className="gui-icon-label">{label}</span>
    </button>
  );
}

/* ---------------------------------------------------------------- Lists */

export type GuiListColumn<Row> = { key: string; label: string; render: (row: Row) => ReactNode; numeric?: boolean; width?: string };

/** A window's list (Xerox's file drawer): click selects a row, double-click or Enter opens it, arrows move. */
export function GuiList<Row>({ columns, rows, rowKey, selected, onSelect, onOpen, label }: {
  columns: GuiListColumn<Row>[]; rows: Row[]; rowKey: (row: Row) => string; selected?: string | null;
  onSelect?: (key: string) => void; onOpen?: (row: Row) => void; label: string;
}) {
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const keys = useMemo(() => rows.map(rowKey), [rows, rowKey]);
  const focusRow = (index: number) => {
    const row = bodyRef.current?.querySelectorAll<HTMLTableRowElement>('tr[data-row]')[index];
    row?.focus(); row?.scrollIntoView({ block: 'nearest' });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, index: number) => {
    const next = event.key === 'ArrowDown' ? index + 1 : event.key === 'ArrowUp' ? index - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : null;
    if (next !== null) { event.preventDefault(); const clamped = Math.max(0, Math.min(rows.length - 1, next)); onSelect?.(keys[clamped]); focusRow(clamped); }
    if (event.key === 'Enter') { event.preventDefault(); onOpen?.(rows[index]); }
  };
  return (
    <table className="gui-list" aria-label={label} role="grid">
      <colgroup>{columns.map((column) => <col key={column.key} style={column.width ? { width: column.width } : undefined} />)}</colgroup>
      <thead><tr>{columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
      <tbody ref={bodyRef}>
        {rows.map((row, index) => (
          <tr key={keys[index]} data-row="" aria-selected={selected === keys[index]} tabIndex={selected === keys[index] || (!selected && index === 0) ? 0 : -1}
            onPointerDown={() => onSelect?.(keys[index])} onDoubleClick={() => onOpen?.(row)} onKeyDown={(event) => onKeyDown(event, index)}>
            {columns.map((column, columnIndex) => (
              <td key={column.key} className={column.numeric ? 'gui-num' : undefined}>
                {columnIndex === 0 ? <span className="gui-list-name">{column.render(row)}</span> : column.render(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
