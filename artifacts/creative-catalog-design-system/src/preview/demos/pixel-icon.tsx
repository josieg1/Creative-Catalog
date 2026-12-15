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
        <p className="cc-eyebrow">Pixel icons · Streamline Pixel</p>
        <p className="cc-body-copy">
          Single-colour pixel icons that inherit the text colour, used exactly as Streamline publishes its free Pixel set;
          the basics it lacks (marked &ldquo;original&rdquo;) are drawn on Streamline&rsquo;s pixel pitch.
        </p>
        <div className="cc-icon-grid">
          {pixelIconNames.map((name) => (
            <figure className="cc-icon-cell" key={name}>
              <PixelIcon name={name} className="pixel-icon--lg" />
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
        <p className="cc-eyebrow">Responsive sizes</p>
        <p className="cc-body-copy">
          Icons have no fixed size: they fill <code>var(--icon-size)</code>, which steps up with screen width
          (below 600px, 600–1199px, 1200px and up). Resize the window to see them change.
        </p>
        <div className="cc-icon-sizes">
          {([
            ['pixel-icon--sm', '--icon-size-sm', '16 · 16 · 18px'],
            ['', '--icon-size', '18 · 20 · 22px'],
            ['pixel-icon--lg', '--icon-size-lg', '40 · 44 · 48px'],
            ['pixel-icon--xl', '--icon-size-xl', '64 · 72 · 84px'],
          ] as const).map(([className, token, steps]) => (
            <span key={token}><PixelIcon name="search" className={className || undefined} /><code>{token}</code><code>{steps}</code></span>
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
        { kind: 'do', text: 'Size icons through --icon-size (or the sm / lg / xl modifiers) so they follow the responsive scale.' },
        { kind: 'do', text: 'Pair icons with a visible label, or pass a title when the icon stands alone.' },
        { kind: 'dont', text: 'Hard-code a pixel size on an icon unless it truly is a one-off.' },
        { kind: 'dont', text: 'Mix in smooth line icons; add a missing icon to the generator instead.' },
      ]} />
    </div>
  );
}
