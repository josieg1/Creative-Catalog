/**
 * Checkbox (marked with an X) and radio (round, the one round control). A label wraps the input, so
 * the whole row is the target. Styles: controls.css.
 */
import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode };

export function Checkbox({ label, indeterminate, className, ...rest }: Props & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  return <label className={['cc-check', className].filter(Boolean).join(' ')}><input ref={ref} type="checkbox" {...rest} />{label}</label>;
}

export function Radio({ label, className, ...rest }: Props) {
  return <label className={['cc-check', className].filter(Boolean).join(' ')}><input type="radio" {...rest} />{label}</label>;
}

/** A labelled set of radios. */
export function RadioGroup<T extends string>({ name, label, options, value, onChange, stack }: {
  name: string; label: string; options: Array<{ value: T; label: ReactNode; disabled?: boolean }>; value: T; onChange: (value: T) => void; stack?: boolean;
}) {
  return (
    <div className={['cc-checks', stack && 'cc-checks--stack'].filter(Boolean).join(' ')} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <Radio key={option.value} name={name} value={option.value} label={option.label} checked={option.value === value}
          disabled={option.disabled} onChange={() => onChange(option.value)} />
      ))}
    </div>
  );
}

export default Checkbox;
