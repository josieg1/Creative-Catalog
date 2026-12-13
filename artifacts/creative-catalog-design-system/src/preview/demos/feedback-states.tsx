import { useState } from 'react';
import { Button } from '../../components/ui/button';
import { EmptyState, ErrorState, LoadingState, SuccessState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

export function FeedbackStatesDemo() {
  const [retrying, setRetrying] = useState(false);
  const retry = () => {
    setRetrying(true);
    window.setTimeout(() => setRetrying(false), 850);
  };
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Loading</p>
        <LoadingState />
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Empty</p>
        <EmptyState title="Nothing on this shelf yet." description="Try a different search, shelf, or tag combination." actionLabel="Clear filters" onAction={() => undefined} />
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Error and retry</p>
        <ErrorState title={retrying ? 'Checking the shelves…' : undefined} description={retrying ? 'The catalog is loading again.' : undefined} onRetry={retry} />
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Success and pending</p>
        <SuccessState>Your entry is on the shelves.</SuccessState>
        <div className="cc-demo-row"><Button disabled>Adding to the shelves…</Button><Button variant="secondary">Try another action</Button></div>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use plain language to tell people what happened and what they can do next.' },
        { kind: 'do', text: 'Pair color and icon cues with text, and make retry actions available when they can help.' },
      ]} />
    </div>
  );
}
