import { PixelIcon, pixelIconNames, streamlineIconNames } from '../../components/ui/pixel-icon';
import { Guidelines } from '../parts';

const usage: Record<string, string> = {
  search: 'Search field',
  searchRemove: 'No results',
  edit: 'Edit entry',
  bin: 'Remove entry',
  save: 'Save changes',
  sliders: 'Open filters',
  list: 'List layout',
  grid: 'Grid layout',
  image: 'Images layout',
  cloudOff: 'Loading failed',
  refresh: 'Retry, refresh details',
  loading: 'In progress',
  book: 'Wordmark mark',
  bookmark: 'Add-to-catalog dialog',
  link: 'Source link',
  notFound: 'Page not found',
  close: 'Close, remove chip',
  plus: 'Add',
  check: 'Selected',
  chevronDown: 'Expand group',
  chevronLeft: 'Previous page',
  chevronRight: 'Next page',
  arrowLeft: 'Back',
  arrowRight: 'Continue',
  arrowUpRight: 'Opens in a new tab',
  info: 'Note',
};

export function PixelIconDemo() {
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Pixel icons · 21 px grid</p>
        <p className="cc-body-copy">
          Single-colour pixel icons that inherit the text colour. Most come from Streamline&rsquo;s free Pixel set;
          the basics it lacks (marked &ldquo;original&rdquo;) are drawn on the same grid.
        </p>
        <div className="cc-icon-grid">
          {pixelIconNames.map((name) => (
            <figure className="cc-icon-cell" key={name}>
              <PixelIcon name={name} size={42} />
              <figcaption>
                <code>{name}</code>
                <span>{usage[name] ?? ''}</span>
                {!streamlineIconNames.includes(name) && <span className="cc-icon-tag">original</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Sizes</p>
        <div className="cc-icon-sizes">
          {[21, 42, 63].map((size) => (
            <span key={size}><PixelIcon name="search" size={size} /><code>{size}px</code></span>
          ))}
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Weights</p>
        <div className="cc-icon-sizes">
          {(['regular', 'bold', 'heavy'] as const).map((weight) => (
            <span key={weight}><PixelIcon name="edit" size={42} weight={weight} /><code>{weight}{weight === 'bold' ? ' (default)' : ''}</code></span>
          ))}
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Credit</p>
        <p className="cc-body-copy">
          Icons by <a href="https://www.streamlinehq.com/icons/pixel">Streamline</a>, licensed{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Keep this credit visible wherever the icons ship.
        </p>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use 21 px (or 42 / 63 px) so every icon pixel lands on a screen pixel.' },
        { kind: 'do', text: 'Pair icons with a visible label, or pass a title when the icon stands alone.' },
        { kind: 'dont', text: 'Use sizes like 16 or 20 px — one-pixel strokes break up below the 21 px grid.' },
        { kind: 'dont', text: 'Mix in smooth line icons; add a missing icon to the generator instead.' },
      ]} />
    </div>
  );
}
