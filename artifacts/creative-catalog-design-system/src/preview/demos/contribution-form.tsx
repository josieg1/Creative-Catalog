import { useState } from 'react';
import { ContributionForm } from '../../components/ui/contribution-form';
import { SuccessState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

const suggestions = [
  { tag: 'topic:lettering', count: 18 },
  { tag: 'medium:print', count: 14 },
  { tag: 'format:archive', count: 7 },
];

export function ContributionFormDemo() {
  const [success, setSuccess] = useState(false);
  return (
    <div className="cc-demo-stack">
      {success && <SuccessState>Suggestion queued for owner review in this preview.</SuccessState>}
      <ContributionForm
        categories={['Typography', 'Posters', 'Ephemera', 'Graphic Design', 'Digital Interfaces']}
        tagSuggestions={suggestions}
        onSubmit={() => setSuccess(true)}
        errorText={undefined}
      />
      <Guidelines items={[
        { kind: 'do', text: 'Use Sheet and SheetRow so labels sit left on desktop and stack cleanly under 600px.' },
        { kind: 'do', text: 'Use Select with CategoryIcon for the main shelf and a framed default button for the primary submit action.' },
      ]} />
    </div>
  );
}
