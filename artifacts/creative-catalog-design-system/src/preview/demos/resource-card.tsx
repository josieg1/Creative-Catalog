import { ResourceCard, type ResourceCardItem } from '../../components/ui/resource-card';
import { Guidelines } from '../parts';

const examples: ResourceCardItem[] = [
  {
    title: 'Fonts In Use',
    category: 'Typography',
    description: 'An independent archive of typography indexed by typeface, format, and topic.',
    era: '1960s–present',
    contributor: 'Mara',
    sourceUrl: 'https://fontsinuse.com/',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:lettering', 'medium:print', 'format:archive', 'era:1960s'],
  },
  {
    title: 'The Printed Ephemera & Matchbook Layout Index',
    category: 'Ephemera',
    description: 'Tickets, matchbooks, and small printed artifacts kept for their layout details.',
    era: '1950s',
    contributor: 'Inez',
    sourceUrl: 'https://archive.org/',
    tags: ['topic:ephemera', 'medium:paper'],
  },
  {
    title: 'Swiss Poster Collection',
    category: 'Posters',
    description: 'Grid-driven exhibition and cultural posters from Zurich and Basel studios.',
    era: '1958–1974',
    contributor: 'Noah',
    sourceUrl: 'https://emuseum.ch/',
    imageUrl: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:swiss', 'medium:print', 'format:poster'],
  },
];

export function ResourceCardDemo() {
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Grid view · square photo tiles (default browse)</p>
        <p className="cc-field-hint">Images lead with no text overlaid. Place the shelf pill and mono metadata directly beneath each 1:1 square photo, with the full wrapping title right underneath, so every pill sits on one straight horizontal baseline and nothing gets cut off. Use 3 columns on standard desktop (840–1599px), 4 on wide monitors (1600px+), and 2 on phones.</p>
        <div className="cc-feed" style={{ ['--feed-min' as string]: '200px' }}>
          {examples.map((item) => <ResourceCard key={item.title} item={item} variant="tile" />)}
        </div>
      </section>

      <section className="cc-demo-panel">
        <p className="cc-eyebrow">List view · dense rows</p>
        <div className="cc-resource-list">
          {examples.map((item) => <ResourceCard key={item.title} item={item} variant="list" />)}
        </div>
      </section>

      <Guidelines items={[
        { kind: 'do', text: 'Let the image lead with titles and shelf pills below it, never overlaid on the artwork.' },
        { kind: 'do', text: 'Place the shelf pill and metadata directly beneath each 1:1 photo (above the full wrapping title) so every pill aligns horizontally and no text is truncated.' },
        { kind: 'do', text: 'Use 3 columns on standard desktop (840–1599px), 4 on wide monitors (1600px+), and 2 on phones with 32px column gutters and 48px desktop row gaps.' },
        { kind: 'do', text: 'Pair every shelf pill with its CategoryIcon and keep era + host in Red Hat Mono.' },
        { kind: 'do', text: 'Use a dithered fallback with the shelf’s CategoryIcon when a source image is missing.' },
        { kind: 'dont', text: 'Split browse into separate Images and Grid modes — use Grid (square tiles) and List only.' },
        { kind: 'dont', text: 'Zoom images on hover — give the thumbnail a 1px ink frame and reverse the title instead.' },
      ]} />
    </div>
  );
}
