import { PixelIcon } from '../../components/ui/pixel-icon';
import { Button } from '../../components/ui/button';
import { Guidelines } from '../parts';

export function ButtonDemo() {
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Action hierarchy</p>
        <div className="cc-demo-row">
          <Button><PixelIcon name="bookmark" /> Add to the collection</Button>
          <Button variant="secondary">Edit entry</Button>
          <Button variant="destructive">Remove</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="link">Visit archive <PixelIcon name="arrowUpRight" /></Button>
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Sizes and states</p>
        <div className="cc-demo-row">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
          <Button disabled><PixelIcon name="refresh" /> Saving…</Button>
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Default action · framed</p>
        <p className="cc-body-copy">The action Return answers carries a heavier inner frame. Put it last in a row of actions.</p>
        <div className="cc-demo-row">
          <Button variant="ghost">Reset</Button>
          <Button variant="secondary">Cancel</Button>
          <Button framed>Done</Button>
          <Button variant="secondary" framed>Save draft</Button>
        </div>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Use the high-contrast primary treatment for the main action in a flow.' },
        { kind: 'do', text: 'Keep destructive actions visually distinct and separate from the primary action.' },
      ]} />
    </div>
  );
}
