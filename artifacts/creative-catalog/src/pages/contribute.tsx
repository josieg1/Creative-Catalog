import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  getGetOwnerSessionQueryKey,
  getGetOwnerSubmissionsQueryKey,
  useCreateCatalogItem,
  useCreateCatalogSubmission,
  useGetCatalogCategories,
  useGetCatalogTags,
  useGetOwnerSession,
} from '@workspace/api-client-react';
import type { CatalogItemInput, CatalogSubmissionInput } from '@workspace/api-client-react';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import { TagPicker } from '@/components/catalog-tags';
import { ShelfPicker } from '@/components/shelf-picker';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';

type FormValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

const blankValues: FormValues = { title: '', sourceUrl: '', category: '', imageUrl: '', description: '', contributor: '' };
const emptyFacets: CatalogFacetFormValues = {
  topics: [], mediums: [], formats: [], periods: [], dateStart: null, dateEnd: null,
  places: [], creators: [], sourceType: null, collectionType: null,
};

export default function ContributePage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const sessionQuery = useGetOwnerSession({ query: { queryKey: getGetOwnerSessionQueryKey() } });
  const categoriesQuery = useGetCatalogCategories();
  const tagsQuery = useGetCatalogTags();
  const createItem = useCreateCatalogItem();
  const createSubmission = useCreateCatalogSubmission();
  const [values, setValues] = useState<FormValues>(blankValues);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(emptyFacets);
  const [tags, setTags] = useState<string[]>([]);
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<number | null>(null);
  const owner = sessionQuery.data?.authenticated === true;
  const isSaving = createItem.isPending || createSubmission.isPending;

  const updateField = (field: keyof FormValues, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const contributor = values.contributor.trim();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\/\S+$/i.test(values.sourceUrl.trim())) {
      setError('Add a title, a category, and a valid http or https source link.');
      return;
    }
    if (!owner && !contributor) {
      setError('Add your name so the owner can review this suggestion.');
      return;
    }
    if (facets.dateStart != null && facets.dateEnd != null && facets.dateStart > facets.dateEnd) {
      setError('The start year must be earlier than or equal to the end year.');
      return;
    }
    setError('');
    const base = {
      title: values.title.trim(),
      sourceUrl: values.sourceUrl.trim(),
      category: values.category.trim(),
      extraCategories: extraCategories.filter((name) => name.trim().toLowerCase() !== values.category.trim().toLowerCase()),
      imageUrl: values.imageUrl.trim() || null,
      description: values.description.trim() || null,
      tags,
      ...facets,
    };

    if (owner) {
      const data: CatalogItemInput = { ...base };
      const input = { data };
      createItem.mutate(input, {
        onSuccess: async (item) => {
          queryClient.setQueryData(getGetCatalogItemQueryKey(item.id), item);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
          ]);
          setLocation(`/items/${item.id}`);
        },
        onError: () => setError('This catalog item could not be saved. Your entries are still here; try again.'),
      });
      return;
    }

    const data: CatalogSubmissionInput = { ...base, contributor };
    const input = { data };
    createSubmission.mutate(input, {
      onSuccess: async (result) => {
        setReceipt(result.id);
        setValues(blankValues);
        setFacets(emptyFacets);
        setTags([]);
        setExtraCategories([]);
        await queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() });
      },
      onError: () => setError('Your suggestion could not be sent for review. Your entries are still here; try again.'),
    });
  };

  return (
    <main className="form-page" data-testid="page-contribute">
      <div className="page-top">
        <Link href="/" className="btn btn-text" data-testid="link-back-from-contribute"><PixelIcon name="arrowLeft" /> Back to catalog</Link>
      </div>
      <div className="form-intro">
        <h1 className="t-headline-m">{owner ? 'Add to the catalog' : 'Suggest a find'}</h1>
        <p className="t-body-l">
          {owner
            ? 'Add a useful archive, printed resource, tool, or Are.na channel directly to the catalog.'
            : 'Share a useful archive, printed resource, tool, or Are.na channel. The owner reviews suggestions before anything appears in the catalog.'}
        </p>
      </div>

      {sessionQuery.isLoading && (
        <div className="contribute-loading" role="status" aria-live="polite" data-testid="status-owner-check">
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="field-hint">Checking owner session…</span>
        </div>
      )}
      {sessionQuery.isError && (
        <div className="state-panel error" role="alert" data-testid="status-owner-check-error">
          <h2>Owner status could not be checked</h2>
          <p>Try again before submitting so this contribution is handled by the right review flow.</p>
          <button type="button" className="btn btn-outlined" onClick={() => sessionQuery.refetch()} data-testid="button-retry-owner-check">Retry</button>
        </div>
      )}
      {receipt !== null && (
        <div className="state-panel" role="status" aria-live="polite" data-testid="status-submission-received">
          <h2>Suggestion sent for review</h2>
          <p>This find is awaiting owner review and will not appear in the public catalog unless it is approved.</p>
          <span className="field-hint">Submission #{receipt}</span>
          <button type="button" className="btn btn-outlined" onClick={() => setReceipt(null)} data-testid="button-submit-another">Suggest another find</button>
        </div>
      )}

      {!sessionQuery.isLoading && !sessionQuery.isError && receipt === null && (
        <form className="form-surface" style={{ marginTop: 0 }} onSubmit={submit} data-testid="form-contribute">
          <div className="form-field">
            <label htmlFor="title">Title *</label>
            <input id="title" value={values.title} onChange={(event) => updateField('title', event.target.value)} required maxLength={180} placeholder="Name of the archive or resource" data-testid="input-title" />
          </div>
          <div className="form-field">
            <label htmlFor="source-url">Source URL *</label>
            <input id="source-url" type="url" value={values.sourceUrl} onChange={(event) => updateField('sourceUrl', event.target.value)} required placeholder="https://" data-testid="input-source-url" />
            <span className="field-hint">A direct link to the collection or source page.</span>
          </div>
          <div className="form-field">
            <label htmlFor="category">Category *</label>
            <input id="category" list="category-options" value={values.category} onChange={(event) => updateField('category', event.target.value)} required maxLength={80} placeholder="Choose or name a category" data-testid="input-category" />
            <datalist id="category-options">{(categoriesQuery.data ?? []).map((category) => <option value={category.name} key={category.name} />)}</datalist>
            {categoriesQuery.isLoading && <span className="field-hint" role="status">Loading category suggestions…</span>}
            {categoriesQuery.isError && <span className="field-hint" role="status">Category suggestions are unavailable; you can still type one.</span>}
          </div>
          {(categoriesQuery.data ?? []).length > 0 && (
            <ShelfPicker mainShelf={values.category} value={extraCategories} onChange={setExtraCategories} shelves={categoriesQuery.data ?? []} idPrefix="contribute" />
          )}
          <div className="form-field">
            <span className="field-label">Tags <span className="label-optional">Optional</span></span>
            <div className="tag-field"><TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="contribute" /></div>
            {tagsQuery.isError && <span className="field-hint" role="status">Shared tag suggestions are unavailable; you can still add your own.</span>}
          </div>
          <div className="form-field">
            <label htmlFor="image-url">Thumbnail image URL <span className="label-optional">Optional</span></label>
            <input id="image-url" type="url" value={values.imageUrl} onChange={(event) => updateField('imageUrl', event.target.value)} placeholder="https://" data-testid="input-image-url" />
          </div>
          <div className="form-field">
            <label htmlFor="description">Description <span className="label-optional">Optional</span></label>
            <textarea id="description" value={values.description} onChange={(event) => updateField('description', event.target.value)} maxLength={1000} placeholder="A concise description of the resource" data-testid="input-description" />
            <span className="field-hint" style={{ textAlign: 'right' }}>{values.description.length}/1000</span>
          </div>
          <CatalogFacetEditor value={facets} onChange={setFacets} idPrefix="contribute" />
          {!owner && (
            <div className="form-field">
              <label htmlFor="contributor">Your name *</label>
              <input id="contributor" value={values.contributor} onChange={(event) => updateField('contributor', event.target.value)} required maxLength={100} autoComplete="name" aria-invalid={Boolean(error && !values.contributor.trim())} data-testid="input-contributor" />
              <span className="field-hint">Required so the owner can review your suggestion.</span>
            </div>
          )}
          {error && <p className="form-error" role="alert" data-testid="text-submit-error">{error}</p>}
          <div className="form-actions">
            <Link href="/" className="btn btn-text" data-testid="link-cancel-contribution">Cancel</Link>
            <button className="btn" type="submit" disabled={isSaving || sessionQuery.isFetching} data-testid="button-submit-contribution">
              {isSaving ? 'Sending…' : owner ? 'Add to catalog' : 'Send for review'}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
