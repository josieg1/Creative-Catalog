import { ArrowUpRight, BookmarkPlus, RotateCw } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Guidelines } from '../parts';

export function ButtonDemo() {
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Action hierarchy</p>
        <div className="cc-demo-row">
          <Button><BookmarkPlus size={15} /> Add to the collection</Button>
          <Button variant="secondary">Edit entry</Button>
          <Button variant="destructive">Remove</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="link">Visit archive <ArrowUpRight size={14} /></Button>
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Sizes and states</p>
        <div className="cc-demo-row">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
          <Button disabled><RotateCw size={14} /> Saving…</Button>
        </div>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use the high-contrast primary treatment for the main action in a flow.' },
        { kind: 'do', text: 'Keep destructive actions visually distinct and separate from the primary action.' },
      ]} />
    </div>
  );
}
