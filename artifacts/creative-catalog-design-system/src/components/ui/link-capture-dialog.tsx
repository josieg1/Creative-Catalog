import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookmarkPlus, LoaderCircle } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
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

const exampleDraft: CaptureDraft = {
  sourceUrl: '',
  title: 'The Printed Ephemera Archive',
  category: 'Ephemera',
  description: 'A collection of everyday printed things, saved for the details you might otherwise miss.',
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
      setError('Check the title, category, and source link before adding this find.');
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
          <span className="cc-dialog-kicker"><BookmarkPlus size={14} /> A new find for the shelves</span>
          <DialogTitle>{saved ? 'It’s on the shelves.' : stage === 'review' ? 'Give it a closer look.' : 'What have you found?'}</DialogTitle>
          <DialogDescription>
            {stage === 'review'
              ? 'Review every suggested detail before sharing.'
              : 'Start with a link to an archive, collection, or visual rabbit hole worth passing along.'}
          </DialogDescription>
        </DialogHeader>
        {saved ? (
          <div className="cc-capture-success" role="status">
            <p>Your reviewed entry is ready to join the collection.</p>
            <Button onClick={() => close(false)}>Done</Button>
          </div>
        ) : stage === 'url' ? (
          <form className="cc-capture-form" onSubmit={inspect}>
            <div className="cc-field">
              <label className="cc-field-label" htmlFor="capture-url">Source link</label>
              <Input id="capture-url" type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" aria-invalid={Boolean(error)} aria-describedby={error ? 'capture-url-error' : undefined} />
              <p className="cc-field-hint">A public page is best; the source link will be saved with your note.</p>
            </div>
            {error && <p className="cc-form-error" role="alert" id="capture-url-error">{error}</p>}
            {inspecting && (
              <div className="cc-capture-progress" role="status" aria-live="polite">
                <span className="cc-capture-skeleton cc-capture-skeleton--wide" />
                <span className="cc-capture-skeleton" />
                <span><LoaderCircle size={14} /> Looking closely at the source…</span>
              </div>
            )}
            <DialogFooter>
              <button className="cc-inline-link" type="button" onClick={() => { setStage('review'); setDraft(exampleDraft); }}>
                Enter details by hand <ArrowUpRight size={13} />
              </button>
              <Button type="submit" disabled={inspecting}>
                <span>{inspecting ? 'Reading the page…' : 'Find its details'}</span> <ArrowRight size={14} />
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <form className="cc-capture-form" onSubmit={save}>
            <div className="cc-capture-source">
              <span>Source inspected</span>
              <strong>{draft.sourceUrl || 'Entered by hand'}</strong>
            </div>
            <div className="cc-capture-image">
              <img src="https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80" alt="" />
              <span>Suggested cover</span>
            </div>
            <div className="cc-form-grid">
              <div className="cc-field">
                <label className="cc-field-label" htmlFor="capture-review-url">Source URL</label>
                <Input id="capture-review-url" type="url" value={draft.sourceUrl} onChange={(event) => setDraft({ ...draft, sourceUrl: event.target.value })} required />
              </div>
              <div className="cc-field">
                <label className="cc-field-label" htmlFor="capture-review-title">Title</label>
                <Input id="capture-review-title" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={180} />
              </div>
              <div className="cc-field">
                <label className="cc-field-label" htmlFor="capture-review-category">Category</label>
                <Input id="capture-review-category" value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} required maxLength={80} />
              </div>
              <div className="cc-field">
                <label className="cc-field-label" htmlFor="capture-review-description">A note about it</label>
                <textarea id="capture-review-description" className="cc-textarea" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={1000} />
              </div>
            </div>
            {error && <p className="cc-form-error" role="alert">{error}</p>}
            <DialogFooter>
              <button className="cc-inline-link" type="button" onClick={() => { setStage('url'); setError(''); }}>
                <ArrowLeft size={13} /> Use another link
              </button>
              <Button type="submit">Add this find <ArrowUpRight size={14} /></Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
