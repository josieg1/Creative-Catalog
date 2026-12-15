/**
 * Choice buttons (Xerox property-sheet style): a joined row of options, the chosen one filled black.
 * `ChoiceGroup` picks one (a radio group: arrow keys move and choose, skipping unavailable options);
 * `MultiChoice` toggles several. Styles: controls.css.
 */
import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export type Choice<T extends string> = { value: T; label: ReactNode; disabled?: boolean; testId?: string };

type Common<T extends string> = {
  options: Choice<T>[];
  /** Accessible name for the group. */
  label: string;
  size?: 'md' | 'sm';
  /** Separate notched buttons instead of a joined row. */
  separate?: boolean;
  className?: string;
};

const groupClass = (size?: 'md' | 'sm', separate?: boolean, className?: string) =>
  ['cc-choices', size === 'sm' && 'cc-choices--sm', separate && 'cc-choices--separate', className].filter(Boolean).join(' ');

/** Arrow / Home / End movement across options, skipping disabled ones and wrapping. */
export function useChoiceKeys<T extends string>(options: Choice<T>[], value: T | undefined, onChange: (value: T) => void) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
    const current = Math.max(0, options.findIndex((option) => option.value === value));
    let next = -1;
    if (step) {
      for (let offset = 1; offset <= options.length; offset += 1) {
        const index = (current + step * offset + options.length * 2) % options.length;
        if (!options[index].disabled) { next = index; break; }
      }
    } else if (event.key === 'Home') next = options.findIndex((option) => !option.disabled);
    else if (event.key === 'End') { for (let index = options.length - 1; index >= 0; index -= 1) if (!options[index].disabled) { next = index; break; } }
    if (next < 0) return;
    event.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return { refs, onKeyDown };
}

export function ChoiceGroup<T extends string>({ options, value, onChange, label, size, separate, className }: Common<T> & { value: T; onChange: (value: T) => void }) {
  const { refs, onKeyDown } = useChoiceKeys(options, value, onChange);
  return (
    <div className={groupClass(size, separate, className)} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((option, index) => (
        <button key={option.value} ref={(node) => { refs.current[index] = node; }} type="button" role="radio" className="cc-choice"
          aria-checked={option.value === value} tabIndex={option.value === value ? 0 : -1} disabled={option.disabled}
          data-testid={option.testId}
          onClick={() => onChange(option.value)}>{option.label}</button>
      ))}
    </div>
  );
}

export function MultiChoice<T extends string>({ options, values, onChange, label, size, separate = true, className }: Common<T> & { values: T[]; onChange: (values: T[]) => void }) {
  return (
    <div className={groupClass(size, separate, className)} role="group" aria-label={label}>
      {options.map((option) => {
        const on = values.includes(option.value);
        return (
          <button key={option.value} type="button" className="cc-choice" aria-pressed={on} aria-checked={on} disabled={option.disabled}
            data-testid={option.testId}
            onClick={() => onChange(on ? values.filter((current) => current !== option.value) : [...values, option.value])}>{option.label}</button>
        );
      })}
    </div>
  );
}

export default ChoiceGroup;
