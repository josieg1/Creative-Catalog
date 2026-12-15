import { useMemo, useState } from 'react';
import * as library from '../../components/ui/pixel-icons';
import { PixelIcon } from '../../components/ui/pixel-icon';

/** "pxMusicVinylRecord" → "music-vinyl-record" (the Streamline id). */
const idOf = (exportName: string) => exportName.slice(2).replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Za-z])([0-9])/g, '$1-$2').toLowerCase();

const icons = (Object.entries(library) as Array<[string, unknown]>)
  .filter((entry): entry is [string, string] => entry[0].startsWith('px') && typeof entry[1] === 'string')
  .map(([exportName, body]) => ({ exportName, body, id: idOf(exportName) }));

const categoryNames: Record<string, string> = {
  interface: 'Interface', business: 'Business', computers: 'Computers', computer: 'Computers', content: 'Content & files', coding: 'Coding & web',
  health: 'Health', entertainment: 'Entertainment', design: 'Design', logo: 'Logos', ecology: 'Ecology', food: 'Food & drink', hand: 'Hands',
  shopping: 'Shopping', music: 'Music', email: 'Email', money: 'Money', beauty: 'Beauty', pet: 'Animals', building: 'Buildings', real: 'Buildings',
  construction: 'Buildings', photography: 'Photography', social: 'Social', internet: 'Internet', weather: 'Weather', phone: 'Phone', mobile: 'Phone',
  vintage: 'Phone', user: 'People', multiple: 'People', single: 'People', search: 'People', video: 'Video', transportation: 'Transport', map: 'Maps',
  technology: 'Technology', school: 'School', travel: 'Travel', romance: 'Romance', change: 'Ecology', non: 'Ecology', chat: 'Email', notification: 'Email',
  send: 'Email', cursor: 'Hands', ui: 'Coding & web',
};

export function PixelIconLibraryDemo() {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const groups = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const map = new Map<string, typeof icons>();
    for (const icon of icons) {
      if (words.some((word) => !icon.id.includes(word))) continue;
      const name = categoryNames[icon.id.split('-')[0]] ?? 'Other';
      map.set(name, [...(map.get(name) ?? []), icon]);
    }
    return [...map].sort((a, b) => b[1].length - a[1].length);
  }, [query]);
  const shown = groups.reduce((total, [, list]) => total + list.length, 0);

  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Pixel icon library · {icons.length} icons</p>
        <p className="cc-body-copy">
          The whole Streamline Pixel free set, unmodified. Every icon is its own export of
          <code> components/ui/pixel-icons</code>, so an app bundles only what it imports. Pick one to see how to use it.
        </p>
        <label className="cc-library-search">
          <PixelIcon name="search" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search icons — e.g. camera, book, train" aria-label="Search icons" />
          <span className="cc-library-count">{shown} shown</span>
        </label>
        {picked && (
          <pre className="cc-library-usage" aria-live="polite">{`import { ${picked} } from '@workspace/creative-catalog-design-system/components/ui/pixel-icons';\n<PixelIcon icon={${picked}} />`}</pre>
        )}
      </section>
      {groups.map(([group, list]) => (
        <section className="cc-demo-panel" key={group}>
          <p className="cc-eyebrow">{group} · {list.length}</p>
          <div className="cc-library-grid">
            {list.map((icon) => (
              <button type="button" key={icon.exportName} className={`cc-library-cell${picked === icon.exportName ? ' is-active' : ''}`}
                onClick={() => setPicked(icon.exportName)} title={icon.id} aria-pressed={picked === icon.exportName}>
                <PixelIcon icon={icon.body} className="pixel-icon--lg" />
                <span>{icon.id.split('-').slice(1).join(' ') || icon.id}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <p className="cc-field-hint">Icons by <a href="https://www.streamlinehq.com/icons/pixel">Streamline</a>, licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
    </div>
  );
}
