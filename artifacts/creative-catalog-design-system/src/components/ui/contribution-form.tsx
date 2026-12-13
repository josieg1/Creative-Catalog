import { useState, type FormEvent } from 'react';
import { ArrowUpRight, BookmarkPlus, Check } from 'lucide-react';
import { Button } from './button';
import { Input } from './input';
import { TagPicker } from './catalog-tags';

export type ContributionValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
  tags: string[];
};

type Props = {
  categories?: string[];
  tagSuggestions?: { tag: string; count: number }[];
  onSubmit?: (values: ContributionValues) => void;
  errorText?: string;
  successText?: string;
  submitting?: boolean;
};

const initialValues: ContributionValues = {
  title: '',
  sourceUrl: '',
  category: '',
  imageUrl: '',
  description: '',
  contributor: '',
  tags: [],
};

export function ContributionForm({
  categories = [],
  tagSuggestions = [],
  onSubmit,
  errorText,
  successText,
  submitting = false,
}: Props) {
  const [values, setValues] = useState(initialValues);
  const update = (field: keyof Omit<ContributionValues, 'tags'>, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(values);
  };

  return (
    <div className="cc-contribution-layout">
      <form className="cc-catalog-form" onSubmit={submit}>
        <div className="cc-form-grid">
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-title">What should we call it? <span>Required</span></label>
            <Input id="contribution-title" value={values.title} onChange={(event) => update('title', event.target.value)} required maxLength={180} placeholder="e.g. The Printed Ephemera Archive" />
          </div>
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-url">Link to the archive <span>Required</span></label>
            <Input id="contribution-url" type="url" value={values.sourceUrl} onChange={(event) => update('sourceUrl', event.target.value)} required placeholder="https://…" />
            <p className="cc-field-hint">A direct link to the collection or source page.</p>
          </div>
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-category">Category <span>Required</span></label>
            <Input id="contribution-category" list="contribution-categories" value={values.category} onChange={(event) => update('category', event.target.value)} required maxLength={80} placeholder="Choose a shelf or name a new one" />
            <datalist id="contribution-categories">{categories.map((category) => <option value={category} key={category} />)}</datalist>
            <p className="cc-field-hint">For small printed artifacts, use “Ephemera”.</p>
          </div>
          <div className="cc-field">
            <label className="cc-field-label">Tags <span>Optional</span></label>
            <TagPicker
              selected={values.tags}
              suggestions={tagSuggestions}
              onChange={(tags: string[]) => setValues((current) => ({ ...current, tags }))}
              idPrefix="contribution"
            />
          </div>
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-image">Thumbnail image URL <span>Optional</span></label>
            <Input id="contribution-image" type="url" value={values.imageUrl} onChange={(event) => update('imageUrl', event.target.value)} placeholder="A cover image helps it find its shelf" />
          </div>
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-note">A note about it <span>Optional</span></label>
            <textarea id="contribution-note" className="cc-textarea" value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={1000} placeholder="What makes this one worth a visit?" />
            <p className="cc-field-hint">{values.description.length}/1000</p>
          </div>
          <div className="cc-field">
            <label className="cc-field-label" htmlFor="contribution-name">Your name <span>Optional</span></label>
            <Input id="contribution-name" value={values.contributor} onChange={(event) => update('contributor', event.target.value)} maxLength={100} placeholder="Optional credit" />
          </div>
        </div>
        {errorText && <p className="cc-form-error" role="alert">{errorText}</p>}
        {successText && <p className="cc-form-success" role="status"><Check size={15} /> {successText}</p>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Adding to the shelves…' : 'Add to the collection'} <ArrowUpRight size={14} />
        </Button>
      </form>
      <aside className="cc-contribution-aside">
        <BookmarkPlus size={21} color="var(--color-accent)" strokeWidth={1.5} />
        <h3>Good shelves are shared.</h3>
        <p>This is a library assembled by curious people. Leave a little context, choose the closest category, and let the archive speak for itself.</p>
        <ul>
          <li>Archives of graphic and visual history</li>
          <li>Collections of printed objects</li>
          <li>Ephemera: the small things worth keeping</li>
          <li>Odd, useful, beautiful rabbit holes</li>
        </ul>
      </aside>
    </div>
  );
}
