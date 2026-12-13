import { useState } from 'react';
import { EditResourceForm } from '../../components/ui/edit-form';
import { MetadataFacets, type MetadataFacetValues } from '../../components/ui/metadata-facets';
import { SuccessState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

const initialFacets: MetadataFacetValues = {
  topics: ['graphic-design'],
  mediums: ['paper'],
  formats: ['archive'],
  periods: [],
  dateStart: 1950,
  dateEnd: 1975,
  places: ['New York'],
  creators: [],
  sourceType: null,
  collectionType: null,
};

export function EditFormDemo() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="cc-demo-stack">
      {saved && <SuccessState>Changes saved in this preview.</SuccessState>}
      <EditResourceForm
        initialValues={{
          title: 'The Printed Ephemera Archive',
          sourceUrl: 'https://archive.org/',
          category: 'Ephemera',
          imageUrl: '',
          description: 'A collection of everyday printed things, saved for the details you might otherwise miss.',
          contributor: 'Mara',
        }}
        initialTags={['topic:graphic-design', 'medium:paper']}
        initialFacets={initialFacets}
        tagSuggestions={[{ tag: 'topic:graphic-design', count: 18 }, { tag: 'medium:paper', count: 14 }]}
        onSave={() => setSaved(true)}
      />
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Metadata review before apply</p>
        <div className="cc-review-panel">
          <p className="cc-field-hint">Review suggestions and existing values. Changes do not apply until the editor chooses an action.</p>
          <dl><div><dt>Creators found on page</dt><dd>Mara, Archive team</dd></div><div><dt>Places found on page</dt><dd>New York</dd></div></dl>
          <div className="cc-demo-row"><button className="cc-button cc-button--primary cc-button--md" type="button">Apply to edit form</button><button className="cc-button cc-button--secondary cc-button--md" type="button">Discard preview</button></div>
        </div>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Keep edit actions attached to the resource they change.' },
        { kind: 'do', text: 'Let people review refreshed metadata before applying it to unsaved form values.' },
      ]} />
    </div>
  );
}
