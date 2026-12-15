/**
 * Property-sheet layout (Xerox): labelled rows in two columns that stack on small screens, an
 * actions row on a rule, and group boxes with their title on the frame. Styles: controls.css.
 */
import type { ReactNode } from 'react';

export function Sheet({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return <div className={['cc-sheet', className].filter(Boolean).join(' ')} role={label ? 'group' : undefined} aria-label={label}>{children}</div>;
}

/** One row: label on the left, control (and optional hint) on the right. */
export function SheetRow({ label, htmlFor, hint, muted, children }: { label: ReactNode; htmlFor?: string; hint?: ReactNode; muted?: boolean; children: ReactNode }) {
  const labelClass = ['cc-sheet-label', muted && 'cc-sheet-label--muted'].filter(Boolean).join(' ');
  return (
    <>
      {htmlFor ? <label className={labelClass} htmlFor={htmlFor}>{label}</label> : <span className={labelClass}>{label}</span>}
      <div className="cc-sheet-control">{children}{hint && <span className="cc-sheet-hint">{hint}</span>}</div>
    </>
  );
}

/** Buttons that finish the sheet, right-aligned on a rule (put the default action last). */
export function SheetActions({ children }: { children: ReactNode }) {
  return <div className="cc-sheet-actions">{children}</div>;
}

/** A group box: a framed set of controls with its title on the frame. */
export function GroupBox({ legend, dotted, children, className }: { legend: ReactNode; dotted?: boolean; children: ReactNode; className?: string }) {
  return <fieldset className={['cc-groupbox', dotted && 'cc-groupbox--dotted', className].filter(Boolean).join(' ')}><legend>{legend}</legend>{children}</fieldset>;
}

export default Sheet;
