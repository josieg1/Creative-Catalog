import { useState, type FormEvent } from 'react';
import { PixelIcon } from './pixel-icon';
import { Button } from './button';
import { Input } from './input';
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
  tagSuggestions?: { tag: string; count: number }[];
  onSave?: (values: { resource: EditableResource; tags: string[]; facets: MetadataFacetValues }) => void;
  saving?: boolean;
  errorText?: string;
};

export function EditResourceForm({
  initialValues,
  initialTags,
  initialFacets,
  tagSuggestions = [],
  onSave,
  saving = false,
  errorText,
}: Props) {
  const [values, setValues] = useState(initialValues);
  const [tags, setTags] = useState(initialTags);
  const [facets, setFacets] = useState(initialFacets);
  const update = (field: keyof EditableResource, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave?.({ resource: values, tags, facets });
  };

  return (
    <form className="cc-catalog-form cc-edit-form" onSubmit={submit}>
      <p className="cc-eyebrow">Edit this entry</p>
      <div className="cc-form-grid">
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-title">Title</label>
          <Input id="edit-resource-title" value={values.title} onChange={(event) => update('title', event.target.value)} required maxLength={180} />
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-url">Archive link</label>
          <Input id="edit-resource-url" type="url" value={values.sourceUrl} onChange={(event) => update('sourceUrl', event.target.value)} required />
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-category">Category</label>
          <Input id="edit-resource-category" value={values.category} onChange={(event) => update('category', event.target.value)} required maxLength={80} />
        </div>
        <div className="cc-field">
          <label className="cc-field-label">Tags</label>
          <TagPicker selected={tags} suggestions={tagSuggestions} onChange={setTags} idPrefix="edit-resource" />
        </div>
        <MetadataFacets value={facets} onChange={setFacets} idPrefix="edit-resource" />
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-image">Thumbnail URL</label>
          <Input id="edit-resource-image" type="url" value={values.imageUrl} onChange={(event) => update('imageUrl', event.target.value)} />
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-description">Description</label>
          <textarea id="edit-resource-description" className="cc-textarea" value={values.description} onChange={(event) => update('description', event.target.value)} maxLength={1000} />
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="edit-resource-contributor">Contributor</label>
          <Input id="edit-resource-contributor" value={values.contributor} onChange={(event) => update('contributor', event.target.value)} maxLength={100} />
        </div>
      </div>
      {errorText && <p className="cc-form-error" role="alert">{errorText}</p>}
      <div className="cc-form-actions">
        <Button type="submit" disabled={saving}><PixelIcon name="save" /> {saving ? 'Saving…' : 'Save changes'}</Button>
        <a className="cc-resource-link" href={values.sourceUrl} target="_blank" rel="noreferrer">Open archive <PixelIcon name="arrowUpRight" /></a>
      </div>
    </form>
  );
}
