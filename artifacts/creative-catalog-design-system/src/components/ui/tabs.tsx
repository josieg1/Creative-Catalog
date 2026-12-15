/**
 * Tabs: property-sheet pages ("Entry | Tags | Shelves"). The selected tab is filled black and sits on
 * the rule; arrow keys switch pages. Styles: controls.css.
 */
import { useId, type ReactNode } from 'react';
import { useChoiceKeys, type Choice } from './choice-group';

export function Tabs<T extends string>({ tabs, value, onChange, label, size, children }: {
  tabs: Choice<T>[]; value: T; onChange: (value: T) => void; label: string; size?: 'md' | 'sm'; children: ReactNode;
}) {
  const { refs, onKeyDown } = useChoiceKeys(tabs, value, onChange);
  const id = useId();
  return (
    <div className="cc-tabs-root">
      <div className={['cc-tabs', size === 'sm' && 'cc-choices--sm'].filter(Boolean).join(' ')} role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((tab, index) => (
          <button key={tab.value} ref={(node) => { refs.current[index] = node; }} type="button" role="tab" className="cc-choice"
            id={`${id}-tab-${tab.value}`} aria-controls={`${id}-panel`} aria-selected={tab.value === value}
            tabIndex={tab.value === value ? 0 : -1} disabled={tab.disabled} onClick={() => onChange(tab.value)}>{tab.label}</button>
        ))}
      </div>
      <div className="cc-tabpanel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${value}`} tabIndex={0}>{children}</div>
    </div>
  );
}

export default Tabs;
