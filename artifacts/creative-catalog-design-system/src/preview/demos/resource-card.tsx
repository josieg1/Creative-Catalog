import { ResourceCard, type ResourceCardItem } from '../../components/ui/resource-card';
import { Guidelines } from '../parts';

const examples: ResourceCardItem[] = [
  {
    title: 'The Printed Ephemera Archive',
    category: 'Ephemera',
    description: 'A collection of everyday printed things, saved for the details you might otherwise miss.',
    contributor: 'Mara',
    sourceUrl: 'https://archive.org/',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:graphic-design', 'medium:paper', 'format:archive', 'era:1960s'],
    index: '018',
  },
  {
    title: 'A Small Index of Book Covers',
    category: 'Archives',
    description: 'A thoughtful visual index for people who collect and compare printed matter.',
    contributor: 'Inez',
    sourceUrl: 'https://archive.org/',
    tags: ['topic:publishing', 'medium:print'],
    index: '024',
  },
];

export function ResourceCardDemo() {
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Image-led collection result</p>
        <div className="cc-resource-grid">
          {examples.map((item) => <ResourceCard key={item.title} item={item} />)}
        </div>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Let the image lead; keep title and description close to the image they explain.' },
        { kind: 'do', text: 'Use the same cover frame and category label when a source image is missing.' },
      ]} />
    </div>
  );
}
