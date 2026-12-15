import { useRef, useState, type FormEvent } from 'react';
import { PixelIcon } from './pixel-icon';
import { categoryIcon } from './category-icon';
import { Button } from './button';
import { Input } from './input';
import { Select } from './menu';
import { Sheet, SheetRow } from './sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

export type CaptureDraft = {
  sourceUrl: string;
  title: string;
  category: string;
  description: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (draft: CaptureDraft) => void;
  initialStage?: 'url' | 'review';
};

const shelves = ['Typography', 'Posters', 'Ephemera', 'Graphic Design', 'Digital Interfaces', 'Photography'];

const exampleDraft: CaptureDraft = {
  sourceUrl: '',
  title: 'Fonts In Use',
  category: 'Typography',
  description: 'An independent archive of typography indexed by typeface, format, and topic.',
};

export function LinkCaptureDialog({ open, onOpenChange, onSave, initialStage = 'url' }: Props) {
  const [stage, setStage] = useState<'url' | 'review'>(initialStage);
  const [url, setUrl] = useState('');
  const [draft, setDraft] = useState(exampleDraft);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const inspectTimer = useRef<number | null>(null);

  const inspect = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^https?:\/\/\S+$/i.test(url.trim())) {
      setError('Use a complete http or https address to inspect a source.');
      return;
    }
    setError('');
    setInspecting(true);
    inspectTimer.current = window.setTimeout(() => {
      setDraft({ ...exampleDraft, sourceUrl: url.trim() });
      setStage('review');
      setInspecting(false);
      inspectTimer.current = null;
    }, 650);
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.title.trim() || !draft.category.trim() || !/^https?:\/\//i.test(draft.sourceUrl.trim())) {
      setError('Check the title, shelf, and source link before adding this find.');
      return;
    }
    setError('');
    onSave?.(draft);
    setSaved(true);
  };
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      if (inspectTimer.current != null) window.clearTimeout(inspectTimer.current);
      inspectTimer.current = null;
      setStage(initialStage);
      setUrl('');
      setDraft(exampleDraft);
      setError('');
      setSaved(false);
      setInspecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="cc-capture-dialog">
        <DialogHeader>
          <span className="cc-dialog-kicker"><PixelIcon name="bookmark" className="pixel-icon--sm" /> Add to the catalog</span>
          <DialogTitle>{saved ? 'Ready for review.' : stage === 'review' ? 'Review details' : 'Paste an archive link'}</DialogTitle>
          <DialogDescription>
            {stage === 'review'
              ? 'Check every suggested detail before submitting.'
              : 'Start with a link to an archive, collection, or Are.na channel.'}
          </DialogDescription>
        </DialogHeader>
        {saved ? (
          <div className="cc-capture-success" role="status">
            <p>Your reviewed entry is ready to join the catalog.</p>
            <Button framed onClick={() => close(false)}>Done</Button>
          </div>
        ) : stage === 'url' ? (
          <form className="cc-capture-form" onSubmit={inspect}>
            <Sheet label="Source link">
              <SheetRow label="Source link" htmlFor="capture-url" hint="A public page works best; the link is saved with the entry.">
                <Input id="capture-url" type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" aria-invalid={Boolean(error)} aria-describedby={error ? 'capture-url-error' : undefined} />
              </SheetRow>
            </Sheet>
            {error && <p className="cc-form-error" role="alert" id="capture-url-error">{error}</p>}
            {inspecting && (
              <div className="cc-capture-progress" role="status" aria-live="polite">
                <span className="cc-capture-skeleton cc-capture-skeleton--wide" />
                <span className="cc-capture-skeleton" />
                <span><PixelIcon name="loading" className="pixel-icon--sm" /> Reading the page…</span>
              </div>
            )}
            <DialogFooter>
              <button className="cc-inline-link" type="button" onClick={() => { setStage('review'); setDraft(exampleDraft); }}>
                Enter details by hand <PixelIcon name="arrowUpRight" />
              </button>
              <Button type="submit" framed disabled={inspecting}>
                <span>{inspecting ? 'Reading…' : 'Find details'}</span> <PixelIcon name="arrowRight" />
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form className="cc-capture-form" onSubmit={save}>
            <div className="cc-capture-source">
              <span>Source inspected</span>
              <strong>{draft.sourceUrl || 'Entered by hand'}</strong>
            </div>
            <figure className="cc-capture-figure">
              <div className="cc-capture-image">
                <img src="https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80" alt="Suggested cover thumbnail" />
              </div>
              <figcaption className="cc-field-hint">Suggested cover thumbnail</figcaption>
            </figure>
            <Sheet label="Entry details">
              <SheetRow label="Source URL" htmlFor="capture-review-url">
                <Input id="capture-review-url" type="url" value={draft.sourceUrl} onChange={(event) => setDraft({ ...draft, sourceUrl: event.target.value })} required />
              </SheetRow>
              <SheetRow label="Title" htmlFor="capture-review-title">
                <Input id="capture-review-title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={180} />
              </SheetRow>
              <SheetRow label="Main shelf">
                <Select
                  label="Main shelf"
                  value={draft.category || null}
                  onChange={(next) => setDraft({ ...draft, category: next })}
                  options={shelves.map((name) => ({ value: name, label: name, icon: categoryIcon(name) }))}
                />
              </SheetRow>
              <SheetRow label="Description" htmlFor="capture-review-description">
                <textarea id="capture-review-description" className="cc-textarea" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={1000} />
              </SheetRow>
            </Sheet>
            {error && <p className="cc-form-error" role="alert">{error}</p>}
            <DialogFooter>
              <button className="cc-inline-link" type="button" onClick={() => { setStage('url'); setError(''); }}>
                <PixelIcon name="arrowLeft" /> Use another link
              </button>
              <Button type="submit" framed>Add this find <PixelIcon name="arrowUpRight" /></Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
