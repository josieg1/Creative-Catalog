import { useState } from 'react';
import { ResourceDetails } from '../../components/ui/resource-details';
import { EditResourceForm } from '../../components/ui/edit-form';
import type { MetadataFacetValues } from '../../components/ui/metadata-facets';
import { Guidelines } from '../parts';

const item = {
  title: 'The Printed Ephemera Archive',
  category: 'Ephemera',
  description: 'A collection of everyday printed things, saved for the details you might otherwise miss.',
  imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
  tags: ['topic:graphic-design', 'medium:paper', 'format:archive'],
  contributor: 'Mara',
  createdAt: 'December 13, 2026',
  sourceUrl: 'https://archive.org/',
  facets: [
    { label: 'Topics', value: 'Graphic design, publishing' },
    { label: 'Era / date', value: '1950–1975' },
    { label: 'Place', value: 'New York' },
  ],
  index: '018',
};

const facetValues: MetadataFacetValues = {
  topics: ['graphic-design', 'publishing'],
  mediums: ['paper'],
  formats: ['archive'],
  periods: ['mid-century'],
  dateStart: 1950,
  dateEnd: 1975,
  places: ['New York'],
  creators: [],
  sourceType: 'independent archive',
  collectionType: 'index',
};

export function ResourceDetailsDemo() {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  return (
    <div className="cc-demo-stack">
      {!editing ? (
        <ResourceDetails item={item} onBack={() => setNotice('Back navigation is app-owned.')} onEdit={() => setEditing(true)} onRemove={() => setNotice('Removal requires app confirmation.')} />
      ) : (
        <EditResourceForm
          initialValues={{ title: item.title, sourceUrl: item.sourceUrl, category: item.category, imageUrl: item.imageUrl, description: item.description, contributor: item.contributor }}
          initialTags={item.tags}
          initialFacets={facetValues}
          tagSuggestions={[]}
          onSave={() => { setEditing(false); setNotice('Edit saved in this preview.'); }}
        />
      )}
      {notice && <p className="cc-field-hint" role="status">{notice}</p>}
      <Guidelines items={[
        { kind: 'do', text: 'Let the image and title establish the entry before showing supporting catalog facts.' },
        { kind: 'do', text: 'Keep the source link easy to find and visually distinct from edit actions.' },
      ]} />
    </div>
  );
}
