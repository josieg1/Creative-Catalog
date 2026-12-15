import { useState } from 'react';
import { ResourceDetails } from '../../components/ui/resource-details';
import { EditResourceForm } from '../../components/ui/edit-form';
import type { MetadataFacetValues } from '../../components/ui/metadata-facets';
import { Guidelines } from '../parts';

const item = {
  title: 'Fonts In Use',
  category: 'Typography',
  groupId: 'design-and-type',
  groupName: 'Design & Type',
  extraCategories: ['Graphic Design', 'Ephemera'],
  description: 'An independent archive of typography indexed by typeface, format, and topic, documenting printed matter and visual identity.',
  imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
  tags: ['topic:lettering', 'medium:print', 'format:archive', 'era:1960s'],
  contributor: 'Mara',
  createdAt: 'December 13, 2026',
  sourceUrl: 'https://fontsinuse.com/',
  facets: [
    { label: 'Topics', value: 'Lettering, editorial design' },
    { label: 'Era / date', value: '1950–2026' },
    { label: 'Place', value: 'International' },
  ],
};

const facetValues: MetadataFacetValues = {
  topics: ['lettering', 'editorial-design'],
  mediums: ['print'],
  formats: ['archive'],
  periods: ['mid-century'],
  dateStart: 1950,
  dateEnd: 2026,
  places: ['International'],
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
        <ResourceDetails
          item={item}
          onBack={() => setNotice('Back navigation is app-owned.')}
          onCopyLink={() => setNotice('Archive link copied in this preview.')}
          onEdit={() => setEditing(true)}
          onRemove={() => setNotice('Removal requires confirmation.')}
        />
      ) : (
        <EditResourceForm
          initialValues={{
            title: item.title,
            sourceUrl: item.sourceUrl,
            category: item.category,
            imageUrl: item.imageUrl,
            description: item.description,
            contributor: item.contributor,
          }}
          initialTags={item.tags}
          initialFacets={facetValues}
          tagSuggestions={[]}
          onSave={() => { setEditing(false); setNotice('Edit saved in this preview.'); }}
        />
      )}
      {notice && <p className="cc-field-hint" role="status">{notice}</p>}
      <Guidelines items={[
        { kind: 'do', text: 'Present the full image cleanly with no overlaid badges; show the main shelf and “Also on” shelves with their CategoryIcons.' },
        { kind: 'do', text: 'Group structured catalog details and record facts inside GroupBoxes as two-column property-sheet rows.' },
        { kind: 'do', text: 'Keep Visit archive as the framed primary action and place secondary/destructive actions in a MenuButton.' },
      ]} />
    </div>
  );
}
