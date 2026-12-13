import { useState } from 'react';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import { Guidelines } from '../parts';

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Modal shell</p>
        <p className="cc-body-copy">Open the dialog to test focus management, Escape-to-close, and a clear primary action.</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button className="cc-dialog-trigger">Open capture dialog</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <p className="cc-dialog-kicker">A new find for the shelves</p>
              <DialogTitle>What have you found?</DialogTitle>
              <DialogDescription>Start with a link to a visual archive worth passing along.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose>
              <Button onClick={() => setOpen(false)}>Continue</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Keep a dialog closed until a person chooses its trigger.' },
        { kind: 'do', text: 'Give modal content a clear title, supporting explanation, and an intentional close path.' },
      ]} />
    </div>
  );
}
