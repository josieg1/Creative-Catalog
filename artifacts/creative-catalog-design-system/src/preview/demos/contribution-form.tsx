import { useState } from 'react';
import { ContributionForm } from '../../components/ui/contribution-form';
import { SuccessState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

const suggestions = [
  { tag: 'topic:graphic-design', count: 18 },
  { tag: 'medium:paper', count: 14 },
  { tag: 'format:archive', count: 7 },
];

export function ContributionFormDemo() {
  const [success, setSuccess] = useState(false);
  return (
    <div className="cc-demo-stack">
      {success && <SuccessState>Preview contribution added to the shelves.</SuccessState>}
      <ContributionForm
        categories={['Archives', 'Collections', 'Ephemera']}
        tagSuggestions={suggestions}
        onSubmit={() => setSuccess(true)}
        errorText={undefined}
      />
      <Guidelines items={[
        { kind: 'do', text: 'Ask for the source link and primary shelf first; keep context and credit optional.' },
        { kind: 'do', text: 'Keep field guidance close to the control and provide a clear success state after submission.' },
      ]} />
    </div>
  );
}
