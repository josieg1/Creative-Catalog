import { useCallback, useState, type FormEvent, type RefObject } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { GroupBox, Sheet, SheetRow } from '@workspace/creative-catalog-design-system/components/ui/sheet';
import { zoomRects } from '@workspace/creative-catalog-design-system/components/ui/gui';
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
  useGetOwnerSession,
  useGetCatalogTags,
  useInspectCatalogLink,
} from '@workspace/api-client-react';
import type { CatalogItemInput, CatalogLinkPreview, CatalogSubmissionInput } from '@workspace/api-client-react';
import { TagPicker } from '@/components/catalog-tags';
import { ShelfPicker } from '@/components/shelf-picker';
import { ShelfSelector } from '@/components/shelf-selector';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import { isStaticSite } from '@/lib/static-site';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogClose,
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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What opened the window (the Add button): the window zooms out of it. */
  zoomFrom?: RefObject<HTMLElement | null>;
};

export default function CatalogCaptureDialog({ open, onOpenChange, zoomFrom }: Props) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const inspectMutation = useInspectCatalogLink();
  const createItemMutation = useCreateCatalogItem();
  const createSubmissionMutation = useCreateCatalogSubmission();
  const sessionQuery = useGetOwnerSession({ query: { enabled: !isStaticSite, queryKey: getGetOwnerSessionQueryKey() } });
  const categoriesQuery = useGetCatalogCategories({ query: { enabled: open, queryKey: getGetCatalogCategoriesQueryKey() } });
  const tagsQuery = useGetCatalogTags({ query: { enabled: open, queryKey: getGetCatalogTagsQueryKey() } });
  const [url, setUrl] = useState('');
  const [preview, setPreview] = useState<CatalogLinkPreview | null>(null);
  const [manualEntry, setManualEntry] = useState(false);
  const [values, setValues] = useState<CaptureValues>(emptyValues);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(emptyFacets);
  const [tags, setTags] = useState<string[]>([]);
  const [extraShelves, setExtraShelves] = useState<string[]>([]);
  const [urlError, setUrlError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [contributor, setContributor] = useState('');
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const owner = sessionQuery.data?.authenticated === true;

  /** Zoom the window out of the Add button as it opens; it stays invisible (but focusable) until then. */
  const zoomIn = useCallback((node: HTMLDivElement | null) => {
    const source = zoomFrom?.current;
    if (!node || !source) return;
    node.dataset.zooming = 'true';
    const from = source.getBoundingClientRect();
    const to = node.getBoundingClientRect();
    void zoomRects(from, to).then(() => { delete node.dataset.zooming; });
  }, [zoomFrom]);
  const saving = createItemMutation.isPending || createSubmissionMutation.isPending;

  const reset = () => {
    setUrl('');
    setPreview(null);
    setManualEntry(false);
    setValues(emptyValues);
    setFacets(emptyFacets);
    setTags([]);
    setExtraShelves([]);
    setUrlError('');
    setSaveError('');
    setContributor('');
    setReceiptId(null);
    inspectMutation.reset();
    createItemMutation.reset();
    createSubmissionMutation.reset();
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
    setManualEntry(false);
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
  const startManualEntry = () => {
    setValues({ ...emptyValues, sourceUrl: url.trim() });
    setFacets(emptyFacets);
    setTags([]);
    setExtraShelves([]);
    setManualEntry(true);
    setSaveError('');
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\/\S+$/i.test(values.sourceUrl.trim())) {
      setSaveError('Check the title, category, and source link before adding this find.');
      return;
    }
    if (!categoriesQuery.data?.some((category) => category.name === values.category)) {
      setSaveError('Choose an existing shelf from the list before saving this find.');
      return;
    }
    if (!owner && !contributor.trim()) {
      setSaveError('Add your name so the owner can review this suggestion.');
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
      extraCategories: extraShelves.filter((name) => name.trim().toLowerCase() !== values.category.trim().toLowerCase()),
      description: values.description.trim() || null,
      imageUrl: values.imageUrl.trim() || null,
      tags,
      ...facets,
    };
    const refreshCatalog = () => Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
    ]);
    if (owner) {
      const input = { data };
      createItemMutation.mutate(input, {
        onSuccess: async (item) => {
          queryClient.setQueryData(getGetCatalogItemQueryKey(item.id), item);
          await refreshCatalog();
          reset();
          onOpenChange(false);
          setLocation(`/items/${item.id}`);
        },
        onError: () => setSaveError('This find could not be added just now. Your edits are still here; try again.'),
      });
      return;
    }
    const submission: CatalogSubmissionInput = { ...data, contributor: contributor.trim() };
    const input = { data: submission };
    createSubmissionMutation.mutate(input, {
      onSuccess: async (receipt) => {
        setReceiptId(receipt.id);
        await queryClient.invalidateQueries({ queryKey: getGetOwnerSubmissionsQueryKey() });
      },
      onError: () => setSaveError('This suggestion could not be sent for review. Your edits are still here; try again.'),
    });
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent
        ref={zoomIn}
        className="capture-dialog gui-window"
        data-active="true"
        data-testid="dialog-catalog-capture"
        onCloseAutoFocus={(event) => {
          // Return focus to what opened the window (the Add button).
          if (zoomFrom?.current) { event.preventDefault(); zoomFrom.current.focus(); }
        }}
      >
        <div className="gui-titlebar capture-titlebar">
          <div className="gui-title">
            <PixelIcon name="bookmark" />
            <DialogTitle className="capture-title">{receiptId !== null ? 'Suggestion sent' : preview ? 'Review details' : owner ? 'Add to the catalog' : 'Suggest a find'}</DialogTitle>
          </div>
          <span className="gui-titlebar-spacer" />
          <DialogClose className="gui-box gui-box--close" aria-label="Close" data-testid="button-close-capture" />
        </div>
        <div className="capture-dialog-inner">
          <DialogHeader className="capture-heading">
            <DialogDescription className="capture-description">
              {preview
                ? 'These suggestions come from the page’s metadata. Check each field before submitting.'
                : manualEntry
                  ? 'The page could not be read. Enter the details yourself; the source link is already filled in.'
                  : owner
                  ? 'Paste a link to an archive or collection. We’ll read the page and suggest its details.'
                  : 'Paste a link to a useful find. The owner reviews suggestions before they appear in the catalog.'}
            </DialogDescription>
          </DialogHeader>

          {receiptId !== null ? (
            <div className="state-panel" role="status" aria-live="polite" data-testid="status-capture-submission">
              <h2>Suggestion sent for review</h2>
              <p>This find is awaiting owner review and will not appear in the catalog unless it is approved.</p>
              <span className="field-hint">Submission #{receiptId}</span>
              <div className="form-actions">
                <button type="button" className="btn btn-outlined" onClick={() => changeOpen(false)} data-testid="button-close-submission-receipt">Close</button>
              </div>
            </div>
          ) : !preview && !manualEntry ? (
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
                <span className="field-hint" data-testid="text-capture-hint">A public page works best.</span>
              </div>
              {urlError && <p className="form-error" role="alert" data-testid="status-capture-validation">{urlError}</p>}
              {inspectMutation.isError && (
                <div className="capture-alert" role="alert" data-testid="status-inspect-error">
                  <span>We couldn’t read that page. You can still use this link and enter the details yourself.</span>
                  <button type="submit" className="btn btn-text" data-testid="button-retry-inspection">
                    <PixelIcon name="refresh" /> Retry
                  </button>
                </div>
              )}
              {inspectMutation.isPending && (
                <div className="capture-progress" role="status" aria-live="polite" data-testid="status-inspecting">
                  <span className="skeleton wide" />
                  <span className="skeleton" />
                  <span className="capture-progress-label"><PixelIcon name="loading" className="spin" /> Reading the page…</span>
                </div>
              )}
              <div className="form-actions split">
                <button type="button" className="btn btn-outlined" onClick={startManualEntry} data-testid="link-manual-entry">
                  Enter manually
                </button>
                <button className="btn cc-button--framed" type="submit" disabled={inspectMutation.isPending || !url.trim()} data-testid="button-inspect-link">
                  {inspectMutation.isPending ? 'Reading…' : 'Continue'}
                </button>
              </div>
            </form>
          ) : (
            <form className="capture-review-form" onSubmit={save} data-density="-1" data-testid="form-review-capture">
              <div className="capture-source" data-testid="text-preview-source">
                <span>Source</span>
                <span>{values.sourceUrl}</span>
              </div>
              {values.imageUrl.trim() && (
                <figure className="cc-stack" data-space="tight" style={{ margin: '0 0 var(--space-group)' }} data-testid="preview-thumbnail">
                  <div className="capture-image-preview" style={{ margin: 0 }}>
                    <img src={values.imageUrl.trim()} alt="" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} />
                  </div>
                  <figcaption className="field-hint">Suggested image</figcaption>
                </figure>
              )}
              <Sheet label={preview ? 'Review captured details' : 'Enter source details'}>
                <SheetRow label="Source URL *" htmlFor="review-source-url">
                  <input id="review-source-url" className="cc-input" type="url" required value={values.sourceUrl} onChange={(event) => updateField('sourceUrl', event.target.value)} data-testid="input-review-source-url" />
                </SheetRow>
                <SheetRow label="Title *" htmlFor="review-title">
                  <input id="review-title" className="cc-input" required maxLength={180} value={values.title} onChange={(event) => updateField('title', event.target.value)} data-testid="input-review-title" />
                </SheetRow>
                <SheetRow label="Category *" htmlFor="capture-main-shelf-select">
                  <ShelfSelector idPrefix="capture" value={values.category} onChange={(category) => updateField('category', category)} categories={categoriesQuery.data ?? []} isLoading={categoriesQuery.isLoading} isError={categoriesQuery.isError} onRetry={() => { void categoriesQuery.refetch(); }} owner={owner} />
                </SheetRow>
                <SheetRow label="Thumbnail URL" htmlFor="review-image-url">
                  <input id="review-image-url" className="cc-input" type="url" value={values.imageUrl} onChange={(event) => updateField('imageUrl', event.target.value)} placeholder="Optional" data-testid="input-review-image-url" />
                </SheetRow>
                <SheetRow label="Description" htmlFor="review-description">
                  <textarea id="review-description" className="cc-textarea" maxLength={1000} value={values.description} onChange={(event) => updateField('description', event.target.value)} data-testid="input-review-description" />
                  <span className="field-hint" data-testid="text-description-count">{values.description.length}/1000</span>
                </SheetRow>
                {!owner && (
                  <SheetRow label="Your name *" htmlFor="capture-contributor" hint="Required so the owner can review your suggestion.">
                    <input id="capture-contributor" className="cc-input" value={contributor} onChange={(event) => setContributor(event.target.value)} required maxLength={100} autoComplete="name" data-testid="input-capture-contributor" />
                  </SheetRow>
                )}
                <div style={{ gridColumn: '1 / -1' }} className="cc-stack" data-space="group">
                  {(categoriesQuery.data ?? []).length > 0 && (
                    <ShelfPicker mainShelf={values.category} value={extraShelves} onChange={setExtraShelves} shelves={categoriesQuery.data ?? []} idPrefix="capture" />
                  )}
                  <CatalogFacetEditor value={facets} onChange={setFacets} idPrefix="capture" />
                  <GroupBox legend="Tags (optional)" dotted>
                    <div className="tag-field"><TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="capture" /></div>
                    {tagsQuery.isLoading && <span className="field-hint" role="status" data-testid="status-tags-loading">Loading shared tag suggestions…</span>}
                    {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-tags-error">Tag suggestions are unavailable; you can still add your own.</span>}
                  </GroupBox>
                </div>
              </Sheet>
              {sessionQuery.isLoading && <p className="field-hint" role="status" data-testid="status-capture-owner-check">Checking owner session…</p>}
              {sessionQuery.isError && (
                <div className="capture-alert" role="alert" data-testid="status-capture-owner-error">
                  <span>Owner status could not be checked. Retry before submitting.</span>
                  <button type="button" className="btn btn-text" onClick={() => sessionQuery.refetch()} data-testid="button-retry-capture-owner">Retry</button>
                </div>
              )}
              {saveError && <p className="form-error" role="alert" data-testid="status-save-error">{saveError}</p>}
              <div className="form-actions split">
                <button type="button" className="btn btn-text" onClick={() => { setPreview(null); setManualEntry(false); setSaveError(''); }} data-testid="button-back-to-url">
                  <PixelIcon name="arrowLeft" /> Change link
                </button>
                <button className="btn cc-button--framed" type="submit" disabled={saving || sessionQuery.isLoading || sessionQuery.isError} data-testid="button-save-captured-item">
                  {saving ? 'Sending…' : owner ? 'Add to catalog' : 'Send for review'}
                </button>
              </div>
              {saving && <p className="capture-status" role="status" data-testid="status-saving-item">{owner ? 'Saving to catalog…' : 'Sending for review…'}</p>}
            </form>
          )}
        </div>
        <footer className="gui-window-footer capture-footer" data-testid="text-capture-step">
          {receiptId !== null ? 'Sent · awaiting review' : preview ? 'Step 2 of 2 · Review details' : 'Step 1 of 2 · Paste a link'}
        </footer>
      </DialogContent>
    </Dialog>
  );
}
