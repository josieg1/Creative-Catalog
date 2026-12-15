import { useState, type FormEvent } from 'react';
import { PixelIcon } from './pixel-icon';
import { categoryIcon } from './category-icon';
import { Button } from './button';
import { Input } from './input';
import { Select } from './menu';
import { GroupBox, Sheet, SheetActions, SheetRow } from './sheet';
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

const defaultCategories = ['Typography', 'Posters', 'Ephemera', 'Graphic Design', 'Digital Interfaces', 'Photography'];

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
  categories = defaultCategories,
  tagSuggestions = [],
  onSubmit,
  errorText,
  successText,
  submitting = false,
}: Props) {
  const [values, setValues] = useState(initialValues);
  const shelfList = categories.length ? categories : defaultCategories;
  const update = (field: keyof Omit<ContributionValues, 'tags'>, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(values);
  };

  return (
    <div className="cc-contribution-layout">
      <form className="cc-catalog-form cc-stack" data-space="inset" onSubmit={submit}>
        <Sheet label="Suggest an archive">
          <SheetRow label="Title" htmlFor="contribution-title">
            <Input id="contribution-title" value={values.title} onChange={(event) => update('title', event.target.value)} required maxLength={180} placeholder="e.g. Fonts In Use" />
          </SheetRow>
          <SheetRow label="Source link" htmlFor="contribution-url" hint="A direct link to the collection or source page.">
            <Input id="contribution-url" type="url" value={values.sourceUrl} onChange={(event) => update('sourceUrl', event.target.value)} required placeholder="https://…" />
          </SheetRow>
          <SheetRow label="Main shelf">
            <Select
              label="Main shelf"
              value={values.category || null}
              onChange={(next) => update('category', next)}
              placeholder="Choose a shelf"
              options={shelfList.map((name) => ({ value: name, label: name, icon: categoryIcon(name) }))}
            />
          </SheetRow>
          <SheetRow label="Thumbnail URL" htmlFor="contribution-image" hint="Optional — a cover image helps it find its shelf.">
            <Input id="contribution-image" type="url" value={values.imageUrl} onChange={(event) => update('imageUrl', event.target.value)} placeholder="https://…" />
          </SheetRow>
          <SheetRow label="Description" htmlFor="contribution-note" hint={`${values.description.length}/1000 — what the archive contains.`}>
            <textarea id="contribution-note" className="cc-textarea" value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={1000} placeholder="What makes this archive worth a visit?" />
          </SheetRow>
          <SheetRow label="Your name" htmlFor="contribution-name" hint="Optional credit.">
            <Input id="contribution-name" value={values.contributor} onChange={(event) => update('contributor', event.target.value)} maxLength={100} placeholder="Optional" />
          </SheetRow>
        </Sheet>

        <GroupBox legend="Tags (optional)" dotted>
          <TagPicker
            selected={values.tags}
            suggestions={tagSuggestions}
            onChange={(tags: string[]) => setValues((current) => ({ ...current, tags }))}
            idPrefix="contribution"
          />
        </GroupBox>

        {errorText && <p className="cc-form-error" role="alert">{errorText}</p>}
        {successText && <p className="cc-form-success" role="status"><PixelIcon name="check" className="pixel-icon--sm" /> {successText}</p>}

        <SheetActions>
          <Button type="button" variant="ghost" onClick={() => setValues(initialValues)}>Reset</Button>
          <Button type="submit" framed disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit suggestion'} <PixelIcon name="arrowUpRight" />
          </Button>
        </SheetActions>
      </form>

      <aside className="cc-contribution-aside cc-stack" data-space="group">
        <PixelIcon name="bookmark" className="pixel-icon--lg" />
        <h3>Good shelves are shared.</h3>
        <p className="cc-measure">Leave a clear description of what the site or channel holds, choose the closest shelf, and let the archive speak for itself.</p>
        <ul>
          <li>Visual archives and design history</li>
          <li>Printed matter, type specimens, and books</li>
          <li>Ephemera and everyday objects</li>
          <li>Tools, directories, and Are.na channels</li>
        </ul>
      </aside>
    </div>
  );
}
