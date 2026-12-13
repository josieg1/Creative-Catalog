import { useState } from 'react';
import { TagList, TagPicker } from '../../components/ui/catalog-tags';
import { Guidelines } from '../parts';

const suggestions = [
  { tag: 'topic:graphic-design', count: 18 },
  { tag: 'topic:ephemera', count: 12 },
  { tag: 'medium:paper', count: 15 },
  { tag: 'medium:photography', count: 8 },
  { tag: 'format:archive', count: 9 },
  { tag: 'era:1960s', count: 5 },
  { tag: 'place:paris', count: 4 },
];

export function TagsDemo() {
  const [selected, setSelected] = useState(['topic:graphic-design', 'medium:paper']);
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Resource tags</p>
        <TagList tags={['topic:graphic-design', 'medium:paper', 'format:archive', 'era:1960s']} />
        <p className="cc-eyebrow cc-eyebrow--spaced">Compact card view</p>
        <TagList tags={['topic:graphic-design', 'medium:paper', 'format:archive', 'era:1960s']} compact />
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Select or add metadata</p>
        <TagPicker
          selected={selected}
          suggestions={suggestions}
          onChange={setSelected}
          idPrefix="tags-demo"
        />
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use tags as supporting metadata that works across primary category shelves.' },
        { kind: 'do', text: 'Show a small useful subset on cards and let people reveal the rest.' },
      ]} />
    </div>
  );
}
