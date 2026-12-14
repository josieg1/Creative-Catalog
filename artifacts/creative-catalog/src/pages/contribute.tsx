import { useState, type FormEvent } from 'react';
import { useLocation, Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  useCreateCatalogItem,
  useGetCatalogCategories,
  useGetCatalogTags,
} from '@workspace/api-client-react';
import type { CatalogItemInput } from '@workspace/api-client-react';
import { TagPicker } from '@/components/catalog-tags';

type FormValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

const blankValues: FormValues = { title: '', sourceUrl: '', category: '', imageUrl: '', description: '', contributor: '' };

export default function ContributePage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateCatalogItem();
  const categoriesQuery = useGetCatalogCategories();
  const tagsQuery = useGetCatalogTags();
  const [values, setValues] = useState<FormValues>(blankValues);
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field: keyof FormValues, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\//i.test(values.sourceUrl.trim())) {
      setError('Add a title, a category, and a valid http(s) archive link.');
      return;
    }
    setError('');
    const data: CatalogItemInput = {
      title: values.title.trim(),
      sourceUrl: values.sourceUrl.trim(),
      category: values.category.trim(),
      ...(tags.length ? { tags } : {}),
      imageUrl: values.imageUrl.trim() || null,
      description: values.description.trim() || null,
      contributor: values.contributor.trim() || null,
    };
    createMutation.mutate({ data }, {
      onSuccess: async (item) => {
        queryClient.setQueryData(getGetCatalogItemQueryKey(item.id), item);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
        ]);
        setSubmitted(true);
        setLocation(`/items/${item.id}`);
      },
      onError: () => setError('The archive could not be added just now. Please try again.'),
    });
  };

  return (
    <main className="form-page">
      <div className="page-top">
        <Link href="/" className="btn btn-text" data-testid="link-back-from-contribute"><PixelIcon name="arrowLeft" /> Back to catalog</Link>
      </div>
      <div className="form-intro">
        <h1 className="t-headline-m">Add an archive</h1>
        <p className="t-body-l">Share a collection, archive or visual resource. Pick the closest category; tags and a short note help people find it.</p>
      </div>
      {submitted && <p className="field-hint" role="status"><PixelIcon name="check" /> Added to the catalog.</p>}
      <form className="form-surface" style={{ marginTop: 0 }} onSubmit={submit} data-testid="form-contribute">
        <div className="form-field">
          <label htmlFor="title">Title *</label>
          <input id="title" value={values.title} onChange={(e) => updateField('title', e.target.value)} required maxLength={180} placeholder="e.g. The Printed Ephemera Archive" data-testid="input-title" />
        </div>
        <div className="form-field">
          <label htmlFor="source-url">Link *</label>
          <input id="source-url" type="url" value={values.sourceUrl} onChange={(e) => updateField('sourceUrl', e.target.value)} required placeholder="https://" data-testid="input-source-url" />
          <span className="field-hint">A direct link to the collection or source page.</span>
        </div>
        <div className="form-field">
          <label htmlFor="category">Category *</label>
          <input id="category" list="category-options" value={values.category} onChange={(e) => updateField('category', e.target.value)} required maxLength={80} placeholder="Choose one or name a new category" data-testid="input-category" />
          <datalist id="category-options">{(categoriesQuery.data ?? []).map((category) => <option value={category.name} key={category.name} />)}</datalist>
          <span className="field-hint">{(categoriesQuery.data ?? []).length ? `${categoriesQuery.data?.length} existing categories. ` : ''}For small printed artifacts, use “Ephemera”.</span>
        </div>
        <div className="form-field">
          <span className="field-label">Tags <span className="label-optional">Optional</span></span>
          <div className="tag-field"><TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="contribute" /></div>
          {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-tag-suggestions">Existing tag suggestions are unavailable; you can still add your own.</span>}
        </div>
        <div className="form-field">
          <label htmlFor="image-url">Thumbnail image URL <span className="label-optional">Optional</span></label>
          <input id="image-url" type="url" value={values.imageUrl} onChange={(e) => updateField('imageUrl', e.target.value)} placeholder="https://" data-testid="input-image-url" />
        </div>
        <div className="form-field">
          <label htmlFor="description">Description <span className="label-optional">Optional</span></label>
          <textarea id="description" value={values.description} onChange={(e) => updateField('description', e.target.value)} maxLength={1000} placeholder="What makes it worth a visit?" data-testid="input-description" />
          <span className="field-hint" style={{ textAlign: 'right' }}>{values.description.length}/1000</span>
        </div>
        <div className="form-field">
          <label htmlFor="contributor">Your name <span className="label-optional">Optional</span></label>
          <input id="contributor" value={values.contributor} onChange={(e) => updateField('contributor', e.target.value)} maxLength={100} data-testid="input-contributor" />
        </div>
        {error && <p className="form-error" role="alert" data-testid="text-submit-error">{error}</p>}
        <div className="form-actions">
          <Link href="/" className="btn btn-text">Cancel</Link>
          <button className="btn" type="submit" disabled={createMutation.isPending} data-testid="button-submit-contribution">
            {createMutation.isPending ? 'Adding…' : 'Add to catalog'}
          </button>
        </div>
      </form>
    </main>
  );
}
