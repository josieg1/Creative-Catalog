import { PixelIcon } from '../components/ui/pixel-icon';
import { Guidelines } from './parts';

const coreColors = [
  { name: 'Primary', variable: '--color-primary', foreground: '--color-primary-foreground' },
  { name: 'Secondary', variable: '--color-secondary', foreground: '--color-secondary-foreground' },
  { name: 'Accent', variable: '--color-accent', foreground: '--color-accent-foreground' },
];

const semanticColors = [
  ['Background', '--color-background'],
  ['Foreground', '--color-foreground'],
  ['Card', '--color-card'],
  ['Muted', '--color-muted'],
  ['Muted text', '--color-muted-foreground'],
  ['Border', '--color-border'],
  ['Input border', '--color-input'],
  ['Focus ring', '--color-ring'],
  ['Destructive', '--color-destructive'],
];

export function OverviewPage() {
  return (
    <div className="cc-foundation-stack">
      <section className="cc-overview-feature">
        <div className="cc-overview-copy">
          <p className="cc-eyebrow">A living library of printed curiosities</p>
          <h2>Good things<br />worth <em>looking at.</em></h2>
          <p>Visual archives, printed matter, and rabbit holes — gathered by people who like to look a little closer.</p>
          <div className="cc-principle-row">
            <span><PixelIcon name="check" /> Image first</span>
            <span><PixelIcon name="check" /> Metadata second</span>
            <span><PixelIcon name="check" /> Clear next step</span>
          </div>
        </div>
        <div className="cc-overview-art" aria-label="Editorial cover illustration" role="img">
          <span className="cc-art-overline">MARGIN NOTES / NO. 001</span>
          <span className="cc-art-block cc-art-block--one" />
          <span className="cc-art-block cc-art-block--two" />
          <span className="cc-art-caption">Keep the good things<br />in circulation</span>
        </div>
      </section>
      <section className="cc-overview-principles">
        <div className="cc-foundation-panel">
          <p className="cc-eyebrow">Core palette</p>
          <div className="cc-core-swatches">
            {coreColors.map(({ name, variable, foreground }) => (
              <div className="cc-core-swatch" key={name}>
                <div style={{ background: `var(${variable})`, color: `var(${foreground})` }}>
                  <span>{name}</span>
                </div>
                <p>{name}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="cc-foundation-panel">
          <p className="cc-eyebrow">Adapted interaction principles</p>
          <div className="cc-principle-note">
            <PixelIcon name="info" />
            <p>Material Design 3 informs semantic color roles, keyboard focus, consistent interaction states, responsive layouts, and explicit feedback. The catalog keeps its editorial typography and restrained geometry, now interpreted through strict grayscale.</p>
          </div>
          <Guidelines items={[
            { kind: 'do', text: 'Give the archive image the strongest visual weight; keep metadata quieter.' },
            { kind: 'do', text: 'Use the primary category as the shelf, then use tags to refine across shelves.' },
          ]} />
        </div>
      </section>
      <section className="cc-foundation-panel">
        <div className="cc-section-heading">
          <div>
            <p className="cc-eyebrow">Source-backed component set</p>
            <h3>Thirteen families across the catalog</h3>
          </div>
          <span className="cc-mono">01 — 13</span>
        </div>
        <div className="cc-pilot-list">
          {[
            'Buttons',
            'Text fields',
            'Tags',
            'Resource cards',
            'Search and filters',
            'Resource details',
            'Contribution form',
            'Structured metadata',
            'Edit resource',
            'Dialog',
            'Link capture',
            'Feedback states',
            'Pagination',
          ].map((name, index) => (
            <div key={name}><span className="cc-pilot-index">{String(index + 1).padStart(2, '0')}</span><span>{name}</span></div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function BrandPage() {
  return (
    <div className="cc-foundation-stack">
      <section className="cc-brand-preview">
        <span className="cc-brand-mark"><PixelIcon name="book" /></span>
        <span className="cc-brand-wordmark">Creative Catalog</span>
        <span className="cc-brand-context">Creative Catalog</span>
      </section>
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Source note</p>
        <h2 className="cc-editorial-heading">Existing header treatment</h2>
        <p className="cc-body-copy">The catalog uses the “Creative Catalog” wordmark with a small pixel book icon. There is no dedicated logo file in the source, so this preview reuses that existing treatment and does not invent a separate mark.</p>
      </section>
    </div>
  );
}

export function ColorsPage() {
  return (
    <div className="cc-foundation-stack">
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Core palette</p>
        <div className="cc-core-swatches">
          {coreColors.map(({ name, variable, foreground }) => (
            <div className="cc-core-swatch" key={name}>
              <div style={{ background: `var(${variable})`, color: `var(${foreground})` }}>
                <span>{name}</span>
              </div>
              <p>{name}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Semantic and surface roles</p>
        <div className="cc-semantic-swatches">
          {semanticColors.map(([name, variable]) => (
            <div className="cc-semantic-swatch" key={name}>
              <span style={{ background: `var(${variable})` }} />
              <span>{name}</span>
              <code>{variable.replace('--color-', '')}</code>
            </div>
          ))}
        </div>
      </section>
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Theme check</p>
         <p className="cc-body-copy">Choose System to follow your device preference, or set Light and Dark directly. Light mode uses a white canvas; dark mode uses a black canvas. Text and controls stay paired with their surface token.</p>
      </section>
    </div>
  );
}

export function FontsPage() {
  return (
    <div className="cc-foundation-stack">
      <section className="cc-font-sample cc-font-sample--display">
        <p className="cc-eyebrow">Redaction 20 · headlines</p>
        <p className="cc-font-display">Print &amp; Paper</p>
        <span>Page, item, form and dialog titles and empty states, always large and bold</span>
      </section>
      <section className="cc-font-sample cc-font-sample--accent">
        <p className="cc-eyebrow">Redaction 70 · wordmark</p>
        <p className="cc-font-accent">Creative Catalog</p>
        <span>The wordmark only</span>
      </section>
      <section className="cc-font-sample cc-font-sample--sans">
        <p className="cc-eyebrow">Red Hat Display · titles and interface</p>
        <p className="cc-font-title">Vintage Italian Graphics</p>
        <span>Bold listing titles, section headings, buttons, filters and labels</span>
      </section>
      <section className="cc-font-sample cc-font-sample--text">
        <p className="cc-eyebrow">Red Hat Text · reading text</p>
        <p className="cc-font-body">A growing index of visual archives, printed matter, and rabbit holes — gathered by people who like to look a little closer.</p>
        <span>Descriptions, form input and longer copy</span>
      </section>
      <section className="cc-font-sample cc-font-sample--mono">
        <p className="cc-eyebrow">Red Hat Mono · small info</p>
        <p className="cc-font-meta">Posters · 1970s · flickr.com · 12 items</p>
        <span>Context lines, counts, tags, hints and metadata labels</span>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Keep mono labels small and use them for metadata, not long reading.' },
        { kind: 'do', text: 'Keep Redaction for large headlines and the wordmark; everything smaller uses the Red Hat family.' },
        { kind: 'dont', text: 'Set small text in Redaction. Small info goes in Red Hat Mono, reading text in Red Hat Text.' },
      ]} />
    </div>
  );
}

export function LayoutPage() {
  const spaces = [4, 8, 12, 16, 24, 32, 48];
  return (
    <div className="cc-foundation-stack">
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Spacing · 4px base step</p>
        <div className="cc-spacing-samples">
          {spaces.map((space) => (
            <div key={space}>
              <span>{space}</span>
              <i style={{ width: `${space * 2}px` }} />
            </div>
          ))}
        </div>
      </section>
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Shape · pixel geometry</p>
        <div className="cc-shape-samples">
          <div><span>square</span></div>
          <div><span>notched</span></div>
          <div><span>ascii box</span></div>
        </div>
        <p className="cc-field-hint">No rounding. Controls and containers are square with a 2px notch cut from each corner, like the pixel icons; dashed text-mode boxes mark empty, disabled and focus states.</p>
      </section>
      <section className="cc-foundation-panel">
        <p className="cc-eyebrow">Interaction · ascii grammar</p>
        <div className="cc-state-samples">
          <span>Default</span>
          <span className="is-hover">Hover</span>
          <span className="is-text">Text hover</span>
          <span className="is-selected">Selected</span>
          <span className="is-focus">Focus</span>
          <span className="is-pressed">Pressed</span>
          <span className="is-disabled">Disabled</span>
          <span className="is-disclosure">Group</span>
          <button type="button">Try me</button>
        </div>
        <pre className="cc-ascii-legend">{`hover   boxed  ->  reverse video        selected  ->  reverse video + "> "
hover   text   ->  [ label ]            focus     ->  1px dashed outline
pressed        ->  nudge 1px            disabled  ->  dashed box, muted ink
disclosure     ->  [+] closed  [-] open busy      ->  stepped spinner, scanlines`}</pre>
        <p className="cc-field-hint">Every state switches instantly, like a terminal redraw: no easing, fades or zoom. Hover and focus the last sample to see the live states.</p>
      </section>
    </div>
  );
}
