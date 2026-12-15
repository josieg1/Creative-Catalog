import { useEffect, useState } from 'react';
import { tokens } from '../../generated/tokens';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { ChoiceGroup } from '../../components/ui/choice-group';
import { Checkbox } from '../../components/ui/checkbox';
import { Sheet, SheetActions, SheetRow } from '../../components/ui/sheet';
import { Guidelines } from '../parts';

const px = (value: string) => Number.parseInt(value, 10);

const rhythmUse: Record<string, string> = {
  tight: 'Inside one control: an icon and its label, a tag’s padding.',
  related: 'Items in one set: chips in a row, a label and its field, a title and its meta line.',
  group: 'Between components in a group: fields in a form, a card’s parts, rows of a sheet.',
  inset: 'Padding around a whole container: a card, panel, dialog or sheet body.',
  section: 'Between groups: sections of a page, a heading and what it introduces.',
  region: 'Between major regions: page header and body, the end of a page.',
};

export function SpacingDemo() {
  const [grid, setGrid] = useState(true);
  return (
    <div className="cc-foundation-stack">
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Scale · 8-point grid with 4px half steps · --space-*</p>
        <p className="cc-field-hint">Every padding, margin, gap and offset is one of these steps. Solid bars are 8px major steps (between components and layout regions); dithered bars are 4px half steps (only inside a single control, such as icon + label or tag padding). 1px and 2px are only for hairlines and the 2px notch. Use the “8px grid” button in the top bar to inspect any tab.</p>
        <div className="cc-space-scale">
          {Object.entries(tokens.space).map(([step, value]) => {
            const num = px(value);
            const isHalf = num > 0 && num % 8 !== 0;
            return (
              <div key={step} className={isHalf ? 'is-half' : ''}>
                <code>--space-{step}</code>
                <span>{value}</span>
                <span className={`cc-space-tier${isHalf ? ' is-half' : ''}`}>
                  {num === 0 ? 'reset' : isHalf ? '4pt · inside' : '8pt · layout'}
                </span>
                <span className="cc-space-tw">p-{step}</span>
                <i style={{ width: value }} />
              </div>
            );
          })}
        </div>
      </section>

      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Rhythm · space by relationship</p>
        <p className="cc-field-hint">The closer two things are related, the less space between them. Reach for these names before raw steps; .cc-stack, .cc-cluster and .cc-inset take them as data-space.</p>
        <div className="cc-rhythm">
          {Object.entries(tokens.rhythm).map(([name, value]) => (
            <div key={name} className="cc-rhythm-row">
              <code>--space-{name}</code>
              <span>{value}</span>
              <i style={{ width: value }} />
              <p>{rhythmUse[name]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Rhythm in use · 8px major / 4px minor grid</p>
        <div className={`cc-rhythm-sample${grid ? ' cc-show-grid' : ''}`}>
          <div className="cc-stack" data-space="section">
            <div className="cc-stack" data-space="related">
              <h3 className="cc-rhythm-heading">Typography</h3>
              <p className="cc-field-hint">8px (--space-related) between heading and line · 32px (--space-section) below this block.</p>
            </div>
            <div className="cc-stack" data-space="group">
              <div className="cc-cluster" data-space="related">
                {['lettering', 'specimen', 'swiss', 'grid'].map((tag) => <span key={tag} className="cc-rhythm-chip">{tag}</span>)}
              </div>
              <div className="cc-cluster" data-space="related">
                <Button size="sm" variant="outline">Cancel</Button>
                <Button size="sm" framed>Save</Button>
              </div>
            </div>
          </div>
        </div>
        <Checkbox label="Show 8px / 4px grid on this sample" checked={grid} onChange={(event) => setGrid(event.target.checked)} />
      </section>

      <Guidelines items={[
        { kind: 'do', text: 'Space by relationship: related 8, group 16, inset 24, section 32. Less space means “these belong together”.' },
        { kind: 'do', text: 'Use multiples of 8 between components; save 4, 12 and 20 for inside a component.' },
        { kind: 'do', text: 'Use --space-* or Tailwind’s whole steps (p-2, gap-4).' },
        { kind: 'dont', text: 'Use half steps (p-1.5, gap-2.5) or odd pixels (6, 10, 14px) to make something “fit”. Change the step, or the content.' },
      ]} />
    </div>
  );
}

function useWindowClass() {
  const classes = Object.entries(tokens.windowClass);
  const pick = () => {
    const width = typeof window === 'undefined' ? 1200 : window.innerWidth;
    return [...classes].reverse().find(([, c]) => width >= px(c.minWidth)) ?? classes[0];
  };
  const [current, setCurrent] = useState(pick);
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 0 : window.innerWidth));
  useEffect(() => {
    const onResize = () => { setCurrent(pick()); setWidth(window.innerWidth); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { name: current[0], values: current[1], width };
}

const className = (name: string) => name.replace(/([A-Z])/g, '-$1').toLowerCase();

export function WindowClassesDemo() {
  const live = useWindowClass();
  const classes = Object.entries(tokens.windowClass);
  return (
    <div className="cc-foundation-stack">
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Window size classes · Material 3</p>
        <p className="cc-field-hint">Layouts change only at these widths. Tailwind’s responsive prefixes follow them: sm: medium, md: expanded, lg: large, xl: extra-large. The design check fails any other width breakpoint.</p>
        <table className="cc-window-table">
          <thead>
            <tr><th>Class</th><th>Width</th><th>Margin</th><th>Gutter</th><th>Pane spacer</th><th>Fixed pane</th><th>Panes</th></tr>
          </thead>
          <tbody>
            {classes.map(([name, c], index) => {
              const next = classes[index + 1]?.[1];
              return (
                <tr key={name} aria-current={live.name === name ? 'true' : undefined}>
                  <td>{live.name === name ? '> ' : ''}{className(name)}</td>
                  <td>{next ? `${c.minWidth}–${px(next.minWidth) - 1}px` : `${c.minWidth} and up`}</td>
                  <td>{c.margin}</td>
                  <td>{c.gutter}</td>
                  <td>{c.spacer}</td>
                  <td>{c.pane}</td>
                  <td>{px(c.minWidth) >= 840 ? '2 side by side' : '1 (others stack or slide in)'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="cc-field-hint" data-testid="window-class-live">This window: {live.width}px, {className(live.name)}. Resize to watch the row move.</p>
      </section>

      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Layout regions · margins, panes and spacer</p>
        <div className="cc-region-diagram" aria-hidden="true">
          <div className="cc-region cc-region--margin"><span>margin</span></div>
          <div className="cc-region cc-region--pane"><span>fixed pane<br />--pane-fixed</span></div>
          <div className="cc-region cc-region--spacer"><span>spacer</span></div>
          <div className="cc-region cc-region--flex">
            <span>flexible pane</span>
            <div className="cc-region-cards">{Array.from({ length: 6 }, (_, index) => <i key={index} />)}</div>
            <span className="cc-region-note">cards · --window-gutter between</span>
          </div>
          <div className="cc-region cc-region--margin"><span>margin</span></div>
        </div>
        <p className="cc-field-hint">Margins hold content off the window edge. Panes are the columns of a layout: one flexible, at most one fixed. The spacer separates panes; a rule may sit in it. Under 840px there is one pane and the others stack below or slide in as a drawer.</p>
      </section>

      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Live · .cc-page + .cc-panes + .cc-feed</p>
        <div className="cc-live-layout">
          <div className="cc-page">
            <div className="cc-panes">
              <aside className="cc-live-pane"><b>Filters</b><span>--pane-fixed</span></aside>
              <div className="cc-feed" style={{ ['--feed-min' as string]: '120px' }}>
                {Array.from({ length: 8 }, (_, index) => <div key={index} className="cc-live-card">{index + 1}</div>)}
              </div>
            </div>
          </div>
        </div>
        <p className="cc-field-hint">These respond to this window’s width, not the panel’s. .cc-panes--supporting puts a 360px pane on the right; .cc-panes--split makes two equal panes.</p>
      </section>

      <Guidelines items={[
        { kind: 'do', text: 'Use --window-margin for the page’s side padding and --window-gutter between cards, so both grow with the window.' },
        { kind: 'do', text: 'Keep one flexible pane; give the other a fixed width (--pane-fixed or --pane-supporting).' },
        { kind: 'dont', text: 'Add breakpoints at 768, 1024 or 1280. Use 600, 840, 1200 or 1600 (max-width one less).' },
      ]} />
    </div>
  );
}

export function TargetsDensityDemo() {
  const [density, setDensity] = useState<'0' | '-1' | '-2'>('0');
  const [era, setEra] = useState('1960s');
  return (
    <div className="cc-foundation-stack">
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Targets · --target-min</p>
        <p className="cc-field-hint">Anything you can press is at least {tokens.target.coarse} square on touch screens and {tokens.target.fine} with a mouse. Small controls keep their look: .cc-target adds an invisible hit area around them (shown dashed here).</p>
        <div className="cc-target-samples">
          <span className="cc-target cc-target-show"><Checkbox label="16px box" defaultChecked /></span>
          <span className="cc-target cc-target-show"><Button size="sm" variant="outline">Small</Button></span>
          <span className="cc-target cc-target-show"><span className="cc-rhythm-chip">tag</span></span>
        </div>
        <p className="cc-field-hint">Leave at least --space-related (8px) between neighbouring targets so their hit areas don’t overlap.</p>
      </section>

      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Density · data-density</p>
        <p className="cc-field-hint">For dense, mouse-driven views (long property sheets, tables), set data-density="-1" or "-2" on a container: control heights lose 4px a step. Spacing between things stays the same. Touch screens ignore it.</p>
        <ChoiceGroup label="Density" size="sm" value={density} onChange={setDensity} options={[{ value: '0', label: 'Default 0' }, { value: '-1', label: '−1' }, { value: '-2', label: '−2' }]} />
        <div data-density={density} className="cc-density-sample">
          <Sheet label="Density sample">
            <SheetRow label="Title" htmlFor="density-title"><Input id="density-title" defaultValue="Fonts In Use" /></SheetRow>
            <SheetRow label="Era"><ChoiceGroup label="Era" value={era} onChange={setEra} options={['1950s', '1960s', '1970s'].map((value) => ({ value, label: value }))} /></SheetRow>
            <SheetRow label="Options"><Checkbox label="Show on the front page" defaultChecked /></SheetRow>
            <SheetActions><Button variant="ghost" size="sm">Reset</Button><Button framed size="sm">Done</Button></SheetActions>
          </Sheet>
        </div>
      </section>

      <Guidelines items={[
        { kind: 'do', text: 'Make small controls (checkboxes, tags, icon buttons) targets with .cc-target instead of padding them out.' },
        { kind: 'dont', text: 'Use density to fit more on a phone. On touch screens targets stay 48px.' },
      ]} />
    </div>
  );
}
