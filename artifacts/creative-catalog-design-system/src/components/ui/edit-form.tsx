import { useState, type FormEvent } from 'react';
import { PixelIcon } from './pixel-icon';
import { categoryIcon } from './category-icon';
import { Button } from './button';
import { Input } from './input';
import { Select } from './menu';
import { GroupBox, Sheet, SheetActions, SheetRow } from './sheet';
import { TagPicker } from './catalog-tags';
import { MetadataFacets, type MetadataFacetValues } from './metadata-facets';

export type EditableResource = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

type Props = {
  initialValues: EditableResource;
  initialTags: string[];
  initialFacets: MetadataFacetValues;
  categories?: string[];
  tagSuggestions?: { tag: string; count: number }[];
  onSave?: (values: { resource: EditableResource; tags: string[]; facets: MetadataFacetValues }) => void;
  onCancel?: () => void;
  saving?: boolean;
  errorText?: string;
};

const defaultCategories = ['Typography', 'Posters', 'Ephemera', 'Graphic Design', 'Digital Interfaces', 'Photography'];

export function EditResourceForm({
  initialValues,
  initialTags,
  initialFacets,
  categories = defaultCategories,
  tagSuggestions = [],
  onSave,
  onCancel,
  saving = false,
  errorText,
}: Props) {
  const [values, setValues] = useState(initialValues);
  const [tags, setTags] = useState(initialTags);
  const [facets, setFacets] = useState(initialFacets);
  const shelfOptions = Array.from(new Set([initialValues.category, ...categories].filter(Boolean)));
  const update = (field: keyof EditableResource, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave?.({ resource: values, tags, facets });
  };

  return (
    <form className="cc-catalog-form cc-edit-form cc-stack" data-space="inset" onSubmit={submit}>
      <p className="cc-eyebrow">Edit entry · property sheet</p>
      <Sheet label="Entry properties">
        <SheetRow label="Title" htmlFor="edit-resource-title">
          <Input id="edit-resource-title" value={values.title} onChange={(event) => update('title', event.target.value)} required maxLength={180} />
        </SheetRow>
        <SheetRow label="Source link" htmlFor="edit-resource-url">
          <Input id="edit-resource-url" type="url" value={values.sourceUrl} onChange={(event) => update('sourceUrl', event.target.value)} required />
        </SheetRow>
        <SheetRow label="Main shelf">
          <Select
            label="Main shelf"
            value={values.category || null}
            onChange={(next) => update('category', next)}
            options={shelfOptions.map((name) => ({ value: name, label: name, icon: categoryIcon(name) }))}
          />
        </SheetRow>
        <SheetRow label="Thumbnail URL" htmlFor="edit-resource-image">
          <Input id="edit-resource-image" type="url" value={values.imageUrl} onChange={(event) => update('imageUrl', event.target.value)} />
        </SheetRow>
        <SheetRow label="Description" htmlFor="edit-resource-description">
          <textarea id="edit-resource-description" className="cc-textarea" value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={1000} />
        </SheetRow>
        <SheetRow label="Contributor" htmlFor="edit-resource-contributor">
          <Input id="edit-resource-contributor" value={values.contributor} onChange={(event) => update('contributor', event.target.value)} maxLength={100} />
        </SheetRow>
        <SheetRow label="Record status" muted hint="Set by the catalog.">
          <Input unavailable defaultValue="Published" aria-label="Record status" />
        </SheetRow>
      </Sheet>

      <GroupBox legend="Tags">
        <TagPicker selected={tags} suggestions={tagSuggestions} onChange={setTags} idPrefix="edit-resource" />
      </GroupBox>

      <MetadataFacets value={facets} onChange={setFacets} idPrefix="edit-resource" />

      {errorText && <p className="cc-form-error" role="alert">{errorText}</p>}

      <SheetActions>
        <a className="cc-resource-link" href={values.sourceUrl} target="_blank" rel="noreferrer">Open archive <PixelIcon name="arrowUpRight" /></a>
        {onCancel && <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" framed disabled={saving}>
          <PixelIcon name="save" /> {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </SheetActions>
    </form>
  );
}
