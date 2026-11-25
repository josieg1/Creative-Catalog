import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, Link } from 'wouter';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookmarkPlus, LoaderCircle, RotateCcw } from 'lucide-react';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  useCreateCatalogItem,
  useGetCatalogCategories,
  useGetCatalogTags,
  useInspectCatalogLink,
} from '@workspace/api-client-react';
import type { CatalogItemInput, CatalogLinkPreview } from '@workspace/api-client-react';
import { TagPicker } from '@/components/catalog-tags';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type CaptureValues = {
  sourceUrl: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
};

const emptyValues: CaptureValues = {
  sourceUrl: '',
  title: '',
  category: '',
  description: '',
  imageUrl: '',
};

const emptyFacets: CatalogFacetFormValues = {
  topics: [],
  mediums: [],
  formats: [],
  periods: [],
  dateStart: null,
  dateEnd: null,
  places: [],
  creators: [],
  sourceType: null,
  collectionType: null,
};

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export default function CatalogCaptureDialog({ open, onOpenChange }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const inspectMutation = useInspectCatalogLink();
  const createMutation = useCreateCatalogItem();
  const categoriesQuery = useGetCatalogCategories({ query: { enabled: open, queryKey: getGetCatalogCategoriesQueryKey() } });
  const tagsQuery = useGetCatalogTags({ query: { enabled: open, queryKey: getGetCatalogTagsQueryKey() } });
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<CatalogLinkPreview | null>(null);
  const [values, setValues] = useState<CaptureValues>(emptyValues);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(emptyFacets);
  const [tags, setTags] = useState<string[]>([]);
  const [urlError, setUrlError] = useState('');
  const [saveError, setSaveError] = useState('');

  const reset = () => {
    setUrl('');
    setPreview(null);
    setValues(emptyValues);
    setFacets(emptyFacets);
    setTags([]);
    setUrlError('');
    setSaveError('');
    inspectMutation.reset();
    createMutation.reset();
  };
  const changeOpen = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };
  const inspect = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedUrl = url.trim();
    if (!/^https?:\/\/\S+$/i.test(normalizedUrl)) {
      setUrlError('Use a complete http or https address to inspect a source.');
      return;
    }
    setUrlError('');
    setSaveError('');
    setPreview(null);
    inspectMutation.mutate({ data: { url: normalizedUrl } }, {
      onSuccess: (result) => {
        setPreview(result);
        setValues({
          sourceUrl: result.sourceUrl,
          title: result.title,
          category: result.category,
          description: result.description ?? '',
          imageUrl: result.imageUrl ?? '',
        });
        setFacets({
          topics: result.topics ?? [],
          mediums: result.mediums ?? [],
          formats: result.formats ?? [],
          periods: result.periods ?? [],
          dateStart: result.dateStart ?? null,
          dateEnd: result.dateEnd ?? null,
          places: result.places ?? [],
          creators: result.creators ?? [],
          sourceType: result.sourceType ?? null,
          collectionType: result.collectionType ?? null,
        });
        setTags(result.tags ?? []);
      },
    });
  };
  const updateField = (field: keyof CaptureValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\/\S+$/i.test(values.sourceUrl.trim())) {
      setSaveError('Check the title, category, and source link before adding this find.');
      return;
    }
    if (facets.dateStart != null && facets.dateEnd != null && facets.dateStart > facets.dateEnd) {
      setSaveError('The start year must be earlier than or equal to the end year.');
      return;
    }
    setSaveError('');
    const data: CatalogItemInput = {
      sourceUrl: values.sourceUrl.trim(),
      title: values.title.trim(),
      category: values.category.trim(),
      description: values.description.trim() || null,
      imageUrl: values.imageUrl.trim() || null,
      tags,
      ...facets,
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
        reset();
        onOpenChange(false);
        setLocation(`/items/${item.id}`);
      },
      onError: () => setSaveError('This find could not be added just now. Your edits are still here; try again.'),
    });
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="capture-dialog" data-testid="dialog-catalog-capture">
        <div className="capture-dialog-inner">
          <DialogHeader className="capture-heading">
            <span className="capture-kicker"><BookmarkPlus size={14} /> A new find for the shelves</span>
            <DialogTitle className="capture-title">{preview ? 'Give it a closer look.' : 'What have you found?'}</DialogTitle>
            <DialogDescription className="capture-description">
              {preview
                ? 'Suggestions use the page metadata and catalog rules, not generated text. Review every detail before sharing.'
                : 'Start with a link to an archive, collection, or visual rabbit hole worth passing along.'}
            </DialogDescription>
          </DialogHeader>

          {!preview ? (
            <form className="capture-url-form" onSubmit={inspect} data-testid="form-inspect-link">
              <div className="form-field">
                <label htmlFor="capture-url">Source link</label>
                <input
                  id="capture-url"
                  type="url"
                  required
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://…"
                  autoFocus
                  data-testid="input-capture-url"
                  aria-invalid={Boolean(urlError || inspectMutation.isError)}
                />
                <span className="field-hint" data-testid="text-capture-hint">A public page is best; the source link will be saved with your note.</span>
              </div>
              {urlError && <p className="capture-error" role="alert" data-testid="status-capture-validation">{urlError}</p>}
              {inspectMutation.isError && (
                <div className="capture-error capture-error-action" role="alert" data-testid="status-inspect-error">
                  <span>We couldn’t read that page. Check the address, or try another public source.</span>
                  <button type="submit" className="capture-text-button" data-testid="button-retry-inspection">
                    <RotateCcw size={13} /> Try again
                  </button>
                </div>
              )}
              {inspectMutation.isPending && (
                <div className="capture-progress" role="status" aria-live="polite" data-testid="status-inspecting">
                  <span className="capture-skeleton capture-skeleton-wide" />
                  <span className="capture-skeleton" />
                  <span className="capture-progress-label"><LoaderCircle size={14} /> Looking closely at the source…</span>
                </div>
              )}
              <div className="capture-dialog-actions">
                <Link href="/contribute" className="capture-manual-link" onClick={() => changeOpen(false)} data-testid="link-manual-entry">
                  Enter details by hand <ArrowUpRight size={13} />
                </Link>
                <button className="button" type="submit" disabled={inspectMutation.isPending || !url.trim()} data-testid="button-inspect-link">
                  {inspectMutation.isPending ? 'Reading the page…' : 'Find its details'} <ArrowRight size={14} />
                </button>
              </div>
            </form>
          ) : (
            <form className="capture-review-form" onSubmit={save} data-testid="form-review-capture">
              <div className="capture-preview-source" data-testid="text-preview-source">
                <span className="capture-source-label">Source inspected</span>
                <span className="capture-source-value">{preview.sourceUrl}</span>
              </div>
              {values.imageUrl.trim() && (
                <div className="capture-image-preview" data-testid="preview-thumbnail">
                  <img src={values.imageUrl.trim()} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} />
                  <span>Suggested cover</span>
                </div>
              )}
              <div className="capture-fields">
                <div className="form-field">
                  <label htmlFor="review-source-url">Source URL *</label>
                  <input id="review-source-url" type="url" required value={values.sourceUrl} onChange={(event) => updateField('sourceUrl', event.target.value)} data-testid="input-review-source-url" />
                </div>
                <div className="form-field">
                  <label htmlFor="review-title">Title *</label>
                  <input id="review-title" required maxLength={180} value={values.title} onChange={(event) => updateField('title', event.target.value)} data-testid="input-review-title" />
                </div>
                <div className="form-field">
                  <label htmlFor="review-category">Category *</label>
                  <input id="review-category" list="capture-category-options" required maxLength={80} value={values.category} onChange={(event) => updateField('category', event.target.value)} data-testid="input-review-category" />
                  <datalist id="capture-category-options">{(categoriesQuery.data ?? []).map((category) => <option value={category.name} key={category.name} />)}</datalist>
                  {categoriesQuery.isLoading && <span className="field-hint" role="status" data-testid="status-categories-loading">Loading shelf names…</span>}
                  {categoriesQuery.isError && <span className="field-hint" role="status" data-testid="status-categories-error">Shelf suggestions are unavailable; you can still enter a category.</span>}
                </div>
                <div className="form-field">
                  <label htmlFor="review-description">A note about it</label>
                  <textarea id="review-description" maxLength={1000} value={values.description} onChange={(event) => updateField('description', event.target.value)} data-testid="input-review-description" />
                  <span className="field-hint" data-testid="text-description-count">{values.description.length}/1000</span>
                </div>
                <div className="form-field">
                  <label htmlFor="review-image-url">Thumbnail URL</label>
                  <input id="review-image-url" type="url" value={values.imageUrl} onChange={(event) => updateField('imageUrl', event.target.value)} placeholder="Optional cover image" data-testid="input-review-image-url" />
                </div>
                <CatalogFacetEditor value={facets} onChange={setFacets} idPrefix="capture" defaultOpen />
                <div className="form-field tag-form-field">
                  <label>Tags <span className="label-optional">Optional</span></label>
                  <TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="capture" />
                  {tagsQuery.isLoading && <span className="field-hint" role="status" data-testid="status-tags-loading">Loading shared tag suggestions…</span>}
                  {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-tags-error">Tag suggestions are unavailable; you can still add your own.</span>}
                </div>
              </div>
              {saveError && <p className="capture-error" role="alert" data-testid="status-save-error">{saveError}</p>}
              <div className="capture-dialog-actions capture-review-actions">
                <button type="button" className="capture-text-button" onClick={() => { setPreview(null); setSaveError(''); }} data-testid="button-back-to-url">
                  <ArrowLeft size={13} /> Use another link
                </button>
                <button className="button" type="submit" disabled={createMutation.isPending} data-testid="button-save-captured-item">
                  {createMutation.isPending ? 'Placing it on the shelves…' : 'Add this find'} <ArrowUpRight size={14} />
                </button>
              </div>
              {createMutation.isPending && <p className="capture-saving-status" role="status" data-testid="status-saving-item">Saving this reviewed entry…</p>}
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
