/**
 * Pop-up menus and select.
 *
 * - `Menu`: the menu panel. Rows invert under the pointer or the arrow keys; the chosen row blinks
 *   twice (60ms steps), then the menu closes. ↑ ↓ Home End move, typing a letter jumps to the next
 *   row starting with it, Return/Space choose, Esc or Tab close. Hard 2px shadow, dotted separators.
 * - `MenuButton`: any button that drops a `Menu` below it.
 * - `Select`: a field-like button that shows its value and opens a menu with the value checked.
 *
 * Styles: controls.css.
 */
import {
  useCallback, useEffect, useId, useRef, useState,
  type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject,
} from 'react';
import { PixelIcon } from './pixel-icon';

export type MenuItem =
  | { kind: 'separator' }
  | { kind: 'heading'; label: string }
  | { kind?: 'item'; label: string; value?: string; shortcut?: string; disabled?: boolean; checked?: boolean; icon?: string; onSelect?: () => void };

type Row = Extract<MenuItem, { label: string; kind?: 'item' }>;
const isRow = (item: MenuItem): item is Row => item.kind === undefined || item.kind === 'item';
const isChoosable = (item: MenuItem): item is Row => isRow(item) && !item.disabled;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type MenuProps = {
  items: MenuItem[];
  onClose: (reason: 'chosen' | 'escape' | 'tab') => void;
  /** Which row to highlight on open: the first, a given index, or none (pointer opening). */
  initial?: 'first' | number | null;
  labelledBy?: string;
  style?: CSSProperties;
  /** Take focus on open (default). Off for a menu shown open for reference. */
  autoFocus?: boolean;
};

export function Menu({ items, onClose, initial = null, labelledBy, style, autoFocus = true }: MenuProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const baseId = useId();
  const start = initial === 'first' ? items.findIndex(isChoosable) : typeof initial === 'number' ? initial : -1;
  const [highlighted, setHighlighted] = useState(start);
  const [blinkOff, setBlinkOff] = useState(false);
  const choosing = useRef(false);

  useEffect(() => { if (autoFocus) listRef.current?.focus({ preventScroll: true }); }, [autoFocus]);

  const move = (direction: 1 | -1, from: number) => {
    for (let step = 1; step <= items.length; step += 1) {
      const index = (from + direction * step + items.length * 2) % items.length;
      if (isChoosable(items[index])) { setHighlighted(index); return; }
    }
  };

  const choose = (index: number) => {
    const item = items[index];
    if (!item || !isChoosable(item) || choosing.current) return;
    choosing.current = true;
    const finish = () => { onClose('chosen'); item.onSelect?.(); };
    setHighlighted(index);
    if (reducedMotion()) { finish(); return; }
    let ticks = 0;
    const timer = window.setInterval(() => {
      ticks += 1;
      setBlinkOff(ticks % 2 === 1);
      if (ticks >= 4) { window.clearInterval(timer); finish(); }
    }, 60);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (choosing.current) { event.preventDefault(); return; }
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1, highlighted); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); move(-1, highlighted === -1 ? items.length : highlighted); }
    else if (event.key === 'Home') { event.preventDefault(); move(1, -1); }
    else if (event.key === 'End') { event.preventDefault(); move(-1, items.length); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (highlighted >= 0) choose(highlighted); }
    else if (event.key === 'Escape') { event.preventDefault(); onClose('escape'); }
    else if (event.key === 'Tab') onClose('tab');
    else if (event.key.length === 1 && /\S/.test(event.key)) {
      // Type-to-jump: the next choosable row whose label starts with the letter.
      const letter = event.key.toLowerCase();
      for (let step = 1; step <= items.length; step += 1) {
        const index = (highlighted + step + items.length) % items.length;
        const item = items[index];
        if (isChoosable(item) && item.label.toLowerCase().startsWith(letter)) { setHighlighted(index); break; }
      }
    }
  };

  return (
    <ul ref={listRef} className="cc-menu" role="menu" tabIndex={-1} aria-labelledby={labelledBy} style={style}
      aria-activedescendant={highlighted >= 0 ? `${baseId}-${highlighted}` : undefined}
      onKeyDown={onKeyDown} onPointerLeave={() => { if (!choosing.current) setHighlighted(-1); }}>
      {items.map((item, index) => {
        if (item.kind === 'separator') return <li key={`s${index}`} role="separator" className="cc-menu-separator" />;
        if (item.kind === 'heading') return <li key={`h${index}`} role="presentation" className="cc-menu-heading">{item.label}</li>;
        const on = highlighted === index && !item.disabled;
        return (
          <li key={`${item.label}-${index}`} id={`${baseId}-${index}`} className="cc-menu-item"
            role={item.checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={item.checked} aria-disabled={item.disabled || undefined}
            data-highlighted={on ? 'true' : undefined} data-blink={on && blinkOff ? 'true' : undefined}
            onPointerEnter={() => { if (!choosing.current && !item.disabled) setHighlighted(index); }}
            onClick={() => choose(index)}>
            <span className="cc-menu-mark">{item.checked ? <PixelIcon name="check" /> : item.icon ? <PixelIcon icon={item.icon} /> : null}</span>
            <span className="cc-menu-label">{item.label}</span>
            {item.shortcut && <span className="cc-menu-key">{item.shortcut}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function useOutside(ref: RefObject<HTMLElement | null>, active: boolean, onOutside: () => void) {
  useEffect(() => {
    if (!active) return undefined;
    const handler = (event: PointerEvent) => { if (ref.current && !ref.current.contains(event.target as Node)) onOutside(); };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [ref, active, onOutside]);
}

/** Drops a menu below any trigger. `trigger` receives the props to spread on its button. */
export function MenuButton({ items, trigger, align = 'start' }: {
  items: MenuItem[];
  trigger: (props: { id: string; 'aria-haspopup': 'menu'; 'aria-expanded': boolean; onClick: () => void; onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void; ref: (node: HTMLButtonElement | null) => void }) => ReactNode;
  align?: 'start' | 'end';
}) {
  const [open, setOpen] = useState<null | 'pointer' | 'keyboard'>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const id = useId();
  const close = useCallback(() => setOpen(null), []);
  useOutside(wrapRef, open !== null, close);
  return (
    <span className="cc-menu-anchor" ref={wrapRef}>
      {trigger({
        id, 'aria-haspopup': 'menu', 'aria-expanded': open !== null,
        onClick: () => setOpen((value) => (value ? null : 'pointer')),
        onKeyDown: (event) => { if (event.key === 'ArrowDown') { event.preventDefault(); setOpen('keyboard'); } },
        ref: (node) => { buttonRef.current = node; },
      })}
      {open && (
        <Menu items={items} labelledBy={id} initial={open === 'keyboard' ? 'first' : null}
          style={{ top: 'calc(100% + 4px)', [align === 'end' ? 'right' : 'left']: 0 }}
          onClose={(reason) => { close(); if (reason !== 'tab') buttonRef.current?.focus(); }} />
      )}
    </span>
  );
}

/** A select: shows the chosen value; opens a menu with it checked and highlighted. */
export function Select<T extends string>({ options, value, onChange, label, placeholder = 'Choose…', disabled, id }: {
  options: Array<{ value: T; label: string; icon?: string; disabled?: boolean }>;
  value: T | null; onChange: (value: T) => void;
  /** Accessible name (use with a visible label via `id` + htmlFor when possible). */
  label: string; placeholder?: string; disabled?: boolean; id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [fromKeyboard, setFromKeyboard] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const autoId = useId();
  const buttonId = id ?? autoId;
  const close = useCallback(() => setOpen(false), []);
  useOutside(wrapRef, open, close);
  const current = options.find((option) => option.value === value);
  const currentIndex = options.findIndex((option) => option.value === value);
  const items: MenuItem[] = options.map((option) => ({ label: option.label, icon: option.icon, disabled: option.disabled, checked: option.value === value, onSelect: () => onChange(option.value) }));
  const openWith = (keyboard: boolean) => { setFromKeyboard(keyboard); setOpen(true); };
  return (
    <span className="cc-menu-anchor" ref={wrapRef}>
      <button ref={buttonRef} id={buttonId} type="button" className="cc-select" aria-haspopup="menu" aria-expanded={open} aria-label={`${label}: ${current?.label ?? placeholder}`}
        disabled={disabled} onClick={() => (open ? close() : openWith(false))}
        onKeyDown={(event) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) { event.preventDefault(); openWith(true); } }}>
        <span className="cc-select-value">
          {current?.icon && <PixelIcon icon={current.icon} />}
          {current ? current.label : <span className="cc-select-placeholder">{placeholder}</span>}
        </span>
        <PixelIcon name="chevronDown" />
      </button>
      {open && (
        <Menu items={items} labelledBy={buttonId} initial={fromKeyboard ? (currentIndex >= 0 ? currentIndex : 'first') : currentIndex >= 0 ? currentIndex : null}
          onClose={(reason) => { close(); if (reason !== 'tab') buttonRef.current?.focus(); }} />
      )}
    </span>
  );
}

export default Menu;
