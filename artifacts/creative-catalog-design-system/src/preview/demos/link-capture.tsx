import { useState } from 'react';
import { PixelIcon } from '../../components/ui/pixel-icon';
import { Button } from '../../components/ui/button';
import { LinkCaptureDialog } from '../../components/ui/link-capture-dialog';
import { Guidelines } from '../parts';

export function LinkCaptureDemo() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Inspect, review, then save</p>
        <p className="cc-body-copy">The dialog stays closed until opened. Use the example URL, review the suggested values, then confirm the entry.</p>
        <div className="cc-demo-row">
          <Button onClick={() => setOpen(true)}><PixelIcon name="bookmark" /> Add to the shelves</Button>
        </div>
        {message && <p className="cc-field-hint" role="status">{message}</p>}
      </section>
      <LinkCaptureDialog open={open} onOpenChange={setOpen} onSave={() => setMessage('Reviewed entry saved in this preview.')} />
      <Guidelines items={[
        { kind: 'do', text: 'Separate page inspection from contribution, so people can correct suggestions before saving.' },
        { kind: 'do', text: 'Keep errors beside the action they explain and preserve the draft when retrying.' },
      ]} />
    </div>
  );
}
