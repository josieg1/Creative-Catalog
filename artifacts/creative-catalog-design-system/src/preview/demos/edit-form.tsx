import { useState } from 'react';
import { EditResourceForm } from '../../components/ui/edit-form';
import type { MetadataFacetValues } from '../../components/ui/metadata-facets';
import { Button } from '../../components/ui/button';
import { GroupBox } from '../../components/ui/sheet';
import { SuccessState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

const initialFacets: MetadataFacetValues = {
  topics: ['lettering'],
  mediums: ['print'],
  formats: ['archive'],
  periods: [],
  dateStart: 1950,
  dateEnd: 2026,
  places: ['International'],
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
          title: 'Fonts In Use',
          sourceUrl: 'https://fontsinuse.com/',
          category: 'Typography',
          imageUrl: '',
          description: 'An independent archive of typography indexed by typeface, format, and topic.',
          contributor: 'Mara',
        }}
        initialTags={['topic:lettering', 'medium:print']}
        initialFacets={initialFacets}
        tagSuggestions={[{ tag: 'topic:lettering', count: 18 }, { tag: 'medium:print', count: 14 }]}
        onSave={() => setSaved(true)}
      />
      <GroupBox legend="Metadata review before apply" dotted>
        <div className="cc-review-panel">
          <p className="cc-field-hint">Review suggestions and existing values. Changes do not apply until the editor chooses an action.</p>
          <dl>
            <div><dt>Creators found on page</dt><dd>Stephen Coles, Florian Hardwig</dd></div>
            <div><dt>Topics found on page</dt><dd>Typography, editorial design</dd></div>
          </dl>
          <div className="cc-demo-row">
            <Button variant="secondary" size="sm">Discard preview</Button>
            <Button size="sm" framed>Apply to edit form</Button>
          </div>
        </div>
      </GroupBox>
      <Guidelines items={[
        { kind: 'do', text: 'Use Sheet rows with unavailable inputs for system-owned values and a framed Save button last.' },
        { kind: 'do', text: 'Let editors review refreshed metadata before applying it to unsaved form values.' },
      ]} />
    </div>
  );
}
