import { useEffect, useLayoutEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { GroupBox, Sheet, SheetActions, SheetRow } from '@workspace/creative-catalog-design-system/components/ui/sheet';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import {
  getGetCatalogItemsQueryOptions,
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  getGetOwnerSessionQueryKey,
  useDeleteCatalogItem,
  useGetCatalogItem,
  useGetCatalogTags,
  useGetCatalogCategories,
  useGetOwnerSession,
  useInspectCatalogItem,
  useUpdateCatalogItem,
} from '@workspace/api-client-react';
import type { CatalogItemUpdate, CatalogLinkPreview } from '@workspace/api-client-react';
import { TagList, TagPicker } from '@/components/catalog-tags';
import { ItemThumbnail, isGifUrl, sourceHost } from '@/components/catalog-media';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import { ShelfPicker } from '@/components/shelf-picker';
import { ShelfSelector } from '@/components/shelf-selector';
import { CategoryIcon } from '@workspace/creative-catalog-design-system/components/ui/category-icon';
import { wasOpenedFromCatalog } from '@/lib/catalog-browse-history';
import { getCatalogTagFilterHref } from '@/lib/catalog-pagination';
import { chunkRelatedTags, selectRelatedCatalogItems } from '@/lib/catalog-related';
import { isStaticSite } from '@/lib/static-site';
import { copyTextToClipboard } from '@/lib/copy-to-clipboard';

type EditValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
};

const relatedItemsPerTag = 96;
const relatedItemsPerShelfGroup = 96;
const relatedItemsLimit = 6;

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

function displayFacets(facets: CatalogFacetFormValues) {
  const rows: Array<[string, string]> = [];
  if (facets.topics.length) rows.push(['Topics', facets.topics.join(', ')]);
  if (facets.mediums.length) rows.push(['Mediums', facets.mediums.join(', ')]);
  if (facets.formats.length) rows.push(['Formats', facets.formats.join(', ')]);
  if (facets.periods.length || facets.dateStart != null || facets.dateEnd != null) {
    const dates = facets.dateStart != null && facets.dateEnd != null
      ? `${facets.dateStart}–${facets.dateEnd}`
      : facets.dateStart != null
        ? `From ${facets.dateStart}`
        : facets.dateEnd != null
          ? `Through ${facets.dateEnd}`
          : '';
    rows.push(['Era / date', [facets.periods.join(', '), dates].filter(Boolean).join(' · ')]);
  }
  if (facets.places.length) rows.push(['Place', facets.places.join(', ')]);
  if (facets.creators.length) rows.push(['Creator', facets.creators.join(', ')]);
  if (facets.sourceType) rows.push(['Source type', facets.sourceType]);
  if (facets.collectionType) rows.push(['Collection type', facets.collectionType]);
  return rows;
}

function uniqueMetadataValues(current: string[], refreshed: string[]) {
  return [...new Set([...current, ...refreshed].map((value) => value.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 12);
}

function parseMetadataInput(value: string, maxLength: number) {
  return [...new Set(value.split(',').map((part) => part.trim().replace(/\s+/g, ' ')).filter(Boolean))]
    .map((part) => part.slice(0, maxLength))
    .slice(0, 12);
}

export default function ItemPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [id]);
  const handleBackToCatalog = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!wasOpenedFromCatalog(id)) return;
    event.preventDefault();
    window.history.back();
  };
  const queryClient = useQueryClient();
  const itemQuery = useGetCatalogItem(id, { query: { queryKey: getGetCatalogItemQueryKey(id), enabled: Number.isFinite(id) && id > 0 } });
  const sessionQuery = useGetOwnerSession({ query: { enabled: !isStaticSite, queryKey: getGetOwnerSessionQueryKey() } });
  const updateMutation = useUpdateCatalogItem();
  const inspectMutation = useInspectCatalogItem();
  const deleteMutation = useDeleteCatalogItem();
  const tagsQuery = useGetCatalogTags();
  const categoriesQuery = useGetCatalogCategories();
  const [extraShelves, setExtraShelves] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(emptyFacets);
  const [metadataPreview, setMetadataPreview] = useState<{
    places: string;
    creators: string;
    foundPlaces: string[];
    foundCreators: string[];
    foundImage: string | null;
  } | null>(null);
  const [metadataError, setMetadataError] = useState('');
  const [values, setValues] = useState<EditValues>({ title: '', sourceUrl: '', category: '', imageUrl: '', description: '', contributor: '' });

  useEffect(() => {
    if (itemQuery.data) {
      const item = itemQuery.data;
      setValues({ title: item.title, sourceUrl: item.sourceUrl, category: item.category, imageUrl: item.imageUrl ?? '', description: item.description ?? '', contributor: item.contributor ?? '' });
      setTags(item.tags ?? []);
      setExtraShelves(item.extraCategories ?? []);
      setFacets({
        topics: item.topics ?? [],
        mediums: item.mediums ?? [],
        formats: item.formats ?? [],
        periods: item.periods ?? [],
        dateStart: item.dateStart ?? null,
        dateEnd: item.dateEnd ?? null,
        places: item.places ?? [],
        creators: item.creators ?? [],
        sourceType: item.sourceType ?? null,
        collectionType: item.collectionType ?? null,
      });
    }
  }, [itemQuery.data]);

  const item = itemQuery.data;
  const itemTags = [...new Set(item?.tags ?? [])];
  const relatedTagBatches = chunkRelatedTags(itemTags);
  const relatedGroupId = categoriesQuery.data?.find((category) =>
    category.name === item?.category || category.legacyNames.includes(item?.category ?? ''),
  )?.groupId;
  const relatedQueryParams = [
    ...relatedTagBatches.map((tags) => ({ anyTags: tags, limit: relatedItemsPerTag })),
    ...(relatedGroupId ? [{ groupId: relatedGroupId, limit: relatedItemsPerShelfGroup }] : []),
  ];
  const relatedQueries = useQueries({
    queries: relatedQueryParams.map((params) => {
      return getGetCatalogItemsQueryOptions(params, {
        query: {
          queryKey: getGetCatalogItemsQueryKey(params),
          staleTime: 5 * 60 * 1000,
        },
      });
    }),
  });
  const relatedItems = selectRelatedCatalogItems(
    item ?? null,
    relatedQueries.flatMap((query) => query.data ?? []),
    relatedItemsLimit,
  );
  const relatedItemsLoading = categoriesQuery.isLoading || relatedQueries.some((query) => query.isLoading);
  const relatedItemsFailed = categoriesQuery.isError || relatedQueries.some((query) => query.isError);
  const isOwner = !isStaticSite && !sessionQuery.isError && !sessionQuery.isFetching && sessionQuery.data?.authenticated === true;
  /** Catalog link for a shelf, by its stable id when known. */
  const shelfHref = (name: string) => {
    const shelf = categoriesQuery.data?.find((category) => category.name === name || category.legacyNames.includes(name));
    return shelf ? `/?shelf=${encodeURIComponent(shelf.id)}` : `/?category=${encodeURIComponent(name)}`;
  };
  const shelfIconId = (name: string) => categoriesQuery.data?.find((category) =>
    category.name === name || category.legacyNames.includes(name),
  )?.iconId;
  const shelfGroupId = (name: string) => categoriesQuery.data?.find((category) =>
    category.name === name || category.legacyNames.includes(name),
  )?.groupId;
  const facetRows = item ? displayFacets({
    topics: item.topics ?? [],
    mediums: item.mediums ?? [],
    formats: item.formats ?? [],
    periods: item.periods ?? [],
    dateStart: item.dateStart ?? null,
    dateEnd: item.dateEnd ?? null,
    places: item.places ?? [],
    creators: item.creators ?? [],
    sourceType: item.sourceType ?? null,
    collectionType: item.collectionType ?? null,
  }) : [];
  const updateRelated = async (updated?: typeof item) => {
    if (updated) queryClient.setQueryData(getGetCatalogItemQueryKey(id), updated);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getGetCatalogItemQueryKey(id) }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
    ]);
  };

  const copyArchiveUrl = async (sourceUrl: string) => {
    setCopyStatus('Copying archive link…');
    const copied = await copyTextToClipboard(sourceUrl);
    setCopyStatus(copied
      ? 'Archive link copied.'
      : 'Could not copy the archive link. Check browser clipboard permissions and try again.');
  };

  const saveChanges = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isOwner || isStaticSite) return;
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\//i.test(values.sourceUrl.trim())) {
      setError('Add a title, category, and a valid http(s) archive link.');
      return;
    }
    if (!categoriesQuery.data?.some((category) => category.name === values.category)) {
      setError('Choose a shelf from the catalog before saving this entry.');
      return;
    }
    if (facets.dateStart != null && facets.dateEnd != null && facets.dateStart > facets.dateEnd) {
      setError('The start year must be earlier than or equal to the end year.');
      return;
    }
    setError('');
    const data: CatalogItemUpdate = {
      title: values.title.trim(),
      sourceUrl: values.sourceUrl.trim(),
      category: values.category.trim(),
      extraCategories: extraShelves.filter((name) => name.trim().toLowerCase() !== values.category.trim().toLowerCase()),
      tags,
      imageUrl: values.imageUrl.trim() || null,
      description: values.description.trim() || null,
      contributor: values.contributor.trim() || null,
      ...facets,
    };
    updateMutation.mutate({ id, data }, {
      onSuccess: async (updated) => {
        await updateRelated(updated);
        setEditing(false);
      },
      onError: (mutationError) => {
        const status = mutationError && typeof mutationError === 'object' ? (mutationError as { status?: number }).status : undefined;
        if (status === 401 || status === 403) {
          setEditing(false);
          setError('Your owner session has ended. Reload this page before trying again.');
          void queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() });
          return;
        }
        setError('That edit did not save. Please try again.');
      },
    });
  };

  const refreshMetadata = () => {
    setMetadataError('');
    setMetadataPreview(null);
    inspectMutation.mutate({ id }, {
      onSuccess: (preview: CatalogLinkPreview) => {
        setMetadataPreview({
          places: uniqueMetadataValues(facets.places, preview.places).join(', '),
          creators: uniqueMetadataValues(facets.creators, preview.creators).join(', '),
          foundPlaces: preview.places,
          foundCreators: preview.creators,
          foundImage: preview.imageUrl && preview.imageUrl !== values.imageUrl.trim() ? preview.imageUrl : null,
        });
      },
      onError: () => setMetadataError('We could not read metadata from this page. Your saved details have not changed.'),
    });
  };

  const removeItem = () => {
    if (!isOwner || isStaticSite || !item || !window.confirm(`Remove “${item.title}” from the collection?`)) return;
    deleteMutation.mutate({ id }, {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemQueryKey(id) }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
        ]);
        setLocation('/');
      },
      onError: (mutationError) => {
        const status = mutationError && typeof mutationError === 'object' ? (mutationError as { status?: number }).status : undefined;
        if (status === 401 || status === 403) {
          setEditing(false);
          setError('Your owner session has ended. Reload this page before trying again.');
          void queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() });
          return;
        }
        setError('This entry could not be removed. Please try again.');
      },
    });
  };

  const backLink = (testId: string) => (
    <div className="page-top">
      <Link href="/" className="btn btn-outlined btn-back cc-target" onClick={handleBackToCatalog} data-testid={testId}><PixelIcon name="arrowLeft" /> Back to catalog</Link>
    </div>
  );

  if (!Number.isFinite(id) || id < 1) return <main className="page cc-page">{backLink('link-back-catalog-invalid')}<div className="state-panel error"><h2 className="t-title-l">This entry has an invalid address.</h2></div></main>;
  if (itemQuery.isLoading) return (
    <main className="page cc-page" aria-busy="true">
      {backLink('link-back-catalog-loading')}
      <div className="detail-grid">
        <div className="skeleton" style={{ aspectRatio: '4 / 3' }} />
        <div>
          <div className="skeleton" style={{ height: 16, width: '30%' }} />
          <div className="skeleton" style={{ height: 40, width: '80%', marginTop: 16 }} />
          <div className="skeleton" style={{ height: 72, width: '95%', marginTop: 24 }} />
        </div>
      </div>
    </main>
  );
  if (itemQuery.isError || !item) return (
    <main className="page cc-page">
      {backLink('link-back-catalog-error')}
      <div className="state-panel">
        <PixelIcon name="searchRemove" className="state-icon pixel-icon--lg" />
        <h2 className="t-title-l">We couldn’t find that entry</h2>
        <p>It may have been removed, or the link may be out of date.</p>
        <button className="btn" onClick={() => itemQuery.refetch()} data-testid="button-retry-item"><PixelIcon name="refresh" /> Try again</button>
      </div>
    </main>
  );

  return (
    <main className="page cc-page">
      {backLink('link-back-catalog')}
      <div className="detail-grid">
        <div className="detail-media">
          <ItemThumbnail item={item} alt={`Thumbnail for ${item.title}`} />
        </div>
        <div className="cc-stack" data-space="inset">
          <div className="cc-stack" data-space="related">
            <p className="detail-overline t-label-l">
              <Link href={shelfHref(item.category)} className="detail-shelf" data-testid="link-item-shelf"><CategoryIcon shelf={item.category} groupId={shelfGroupId(item.category)} iconId={shelfIconId(item.category)} className="pixel-icon--sm" />{item.category}</Link>
              {(item.extraCategories ?? []).length > 0 && <>
                <span className="detail-also-on"> · also on </span>
                {(item.extraCategories ?? []).map((name, index) => (
                  <span key={name}>{index > 0 && ', '}<Link href={shelfHref(name)} className="detail-shelf" data-testid="link-item-extra-shelf"><CategoryIcon shelf={name} groupId={shelfGroupId(name)} iconId={shelfIconId(name)} className="pixel-icon--sm" />{name}</Link></span>
                ))}
              </>}
            </p>
            <h1 className="detail-title" data-testid="text-item-title">{item.title}</h1>
            {item.description && <p className="detail-description t-body-l cc-measure">{item.description}</p>}
          </div>
          <div className="detail-actions">
            <a href={item.sourceUrl} className="btn cc-button--framed" target="_blank" rel="noreferrer" data-testid="link-visit-archive"><PixelIcon name="arrowUpRight" /> Visit archive</a>
            <button type="button" className="btn btn-outlined" onClick={() => { void copyArchiveUrl(item.sourceUrl); }} aria-label="Copy archive URL" aria-describedby={copyStatus ? 'status-copy-archive-link' : undefined} data-testid="button-copy-archive-link"><PixelIcon name="link" /> Copy archive link</button>
            {!isStaticSite && isOwner && <>
              <button className="btn btn-outlined" onClick={() => { setEditing((value) => !value); setError(''); }} aria-expanded={editing} data-testid="button-edit-item">{editing ? <PixelIcon name="close" /> : <PixelIcon name="edit" />}{editing ? 'Close editor' : 'Edit'}</button>
              <button className="btn btn-danger" onClick={removeItem} disabled={deleteMutation.isPending} data-testid="button-delete-item"><PixelIcon name="bin" />{deleteMutation.isPending ? 'Removing…' : 'Remove'}</button>
            </>}
          </div>
          {copyStatus && <p id="status-copy-archive-link" className="field-hint" role="status" aria-live="polite" aria-atomic="true" data-testid="status-copy-archive-link">{copyStatus}</p>}
          {!isStaticSite && sessionQuery.isFetching && (
            <p className="field-hint" role="status" aria-live="polite" data-testid="status-owner-controls-loading">Checking owner access before showing edit controls…</p>
          )}
          {!isStaticSite && sessionQuery.isError && (
            <div className="inline-error" role="alert" data-testid="status-owner-controls-error">
              Owner access could not be checked. Edit and remove controls are hidden.
              <button type="button" onClick={() => sessionQuery.refetch()} data-testid="button-retry-owner-controls">Retry</button>
            </div>
          )}
          {error && !editing && <p className="form-error" role="alert">{error}</p>}

          {editing && isOwner && !isStaticSite && (
            <form className="form-surface" onSubmit={saveChanges} data-density="-1" data-testid="form-edit-item">
              <h2 className="t-title-l">Edit entry</h2>
              <Sheet label="Edit entry">
                <SheetRow label="Title" htmlFor="edit-title">
                  <input id="edit-title" className="cc-input" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} maxLength={180} required data-testid="input-edit-title" />
                </SheetRow>
                <SheetRow label="Archive link" htmlFor="edit-url">
                  <input id="edit-url" className="cc-input" type="url" value={values.sourceUrl} onChange={(e) => setValues({ ...values, sourceUrl: e.target.value })} required data-testid="input-edit-url" />
                </SheetRow>
                <SheetRow label="Category" htmlFor="edit-main-shelf-select">
                  <ShelfSelector idPrefix="edit" value={values.category} onChange={(category) => setValues((current) => ({ ...current, category }))} categories={categoriesQuery.data ?? []} isLoading={categoriesQuery.isLoading} isError={categoriesQuery.isError} onRetry={() => { void categoriesQuery.refetch(); }} owner={isOwner && !isStaticSite} />
                </SheetRow>
                <SheetRow label="Thumbnail URL" htmlFor="edit-image">
                  <input id="edit-image" className="cc-input" type="url" value={values.imageUrl} onChange={(e) => setValues({ ...values, imageUrl: e.target.value })} data-testid="input-edit-image" />
                </SheetRow>
                <SheetRow label="Description" htmlFor="edit-description">
                  <textarea id="edit-description" className="cc-textarea" value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} maxLength={1000} data-testid="input-edit-description" />
                </SheetRow>
                <SheetRow label="Contributor" htmlFor="edit-contributor">
                  <input id="edit-contributor" className="cc-input" value={values.contributor} onChange={(e) => setValues({ ...values, contributor: e.target.value })} maxLength={100} data-testid="input-edit-contributor" />
                </SheetRow>
                <div style={{ gridColumn: '1 / -1' }} className="cc-stack" data-space="group">
                  <ShelfPicker mainShelf={values.category} value={extraShelves} onChange={setExtraShelves} shelves={categoriesQuery.data ?? []} idPrefix="edit" />
                  <GroupBox legend="Tags" dotted>
                    <div className="tag-field"><TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="edit" /></div>
                    {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-edit-tag-suggestions">Existing tag suggestions are unavailable; you can still add your own.</span>}
                  </GroupBox>
                  <CatalogFacetEditor
                    value={facets}
                    onChange={setFacets}
                    idPrefix="edit"
                    onRefreshMetadata={refreshMetadata}
                    refreshingMetadata={inspectMutation.isPending}
                  />
                  {metadataError && <p className="form-error" role="alert" data-testid="status-refresh-metadata-error">{metadataError}</p>}
                  {metadataPreview && (
                    <section className="metadata-review" aria-label="Review refreshed page metadata" data-testid="panel-refresh-metadata">
                      <h3 className="t-title-s">Review page metadata</h3>
                      <span className="field-hint">Existing details are included. Edit the lists, then apply them to the form. Nothing is saved until you choose Save.</span>
                      {metadataPreview.foundImage && (
                        <div className="found-image">
                          <div className="found-image-thumb"><img src={metadataPreview.foundImage} alt="" /></div>
                          <div>
                            <p className="t-title-s" style={{ margin: 0 }}>{isGifUrl(metadataPreview.foundImage) ? 'GIF thumbnail found' : 'Thumbnail found'}</p>
                            <p className="field-hint" style={{ margin: '2px 0 8px', overflowWrap: 'anywhere' }}>{metadataPreview.foundImage}</p>
                            <button type="button" className="btn btn-tonal" onClick={() => { setValues({ ...values, imageUrl: metadataPreview.foundImage ?? values.imageUrl }); setMetadataPreview({ ...metadataPreview, foundImage: null }); }} data-testid="button-use-found-image">Use this thumbnail</button>
                          </div>
                        </div>
                      )}
                      <dl className="metadata-found">
                        <div><dt>Creators found on page</dt><dd>{metadataPreview.foundCreators.join(', ') || 'None found'}</dd></div>
                        <div><dt>Places found on page</dt><dd>{metadataPreview.foundPlaces.join(', ') || 'None found'}</dd></div>
                      </dl>
                      <div className="form-field">
                        <label htmlFor="refresh-creators">Creators</label>
                        <input id="refresh-creators" value={metadataPreview.creators} onChange={(event) => setMetadataPreview({ ...metadataPreview, creators: event.target.value })} maxLength={1200} data-testid="input-refresh-creators" />
                      </div>
                      <div className="form-field">
                        <label htmlFor="refresh-places">Places</label>
                        <input id="refresh-places" value={metadataPreview.places} onChange={(event) => setMetadataPreview({ ...metadataPreview, places: event.target.value })} maxLength={960} data-testid="input-refresh-places" />
                      </div>
                      <div className="form-actions">
                        <button className="btn btn-text" type="button" onClick={() => setMetadataPreview(null)} data-testid="button-discard-refreshed-metadata">Discard</button>
                        <button
                          className="btn btn-tonal"
                          type="button"
                          onClick={() => {
                            setFacets({
                              ...facets,
                              creators: parseMetadataInput(metadataPreview.creators, 100),
                              places: parseMetadataInput(metadataPreview.places, 80),
                            });
                            setMetadataPreview(null);
                            setMetadataError('');
                          }}
                          data-testid="button-apply-refreshed-metadata"
                        >
                          Apply to form
                        </button>
                      </div>
                    </section>
                  )}
                  {error && <p className="form-error" role="alert">{error}</p>}
                </div>
                <SheetActions>
                  <button className="btn btn-text" type="button" onClick={() => { setEditing(false); setError(''); }} data-testid="button-cancel-edit">Cancel</button>
                  <button className="btn cc-button--framed" type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit"><PixelIcon name="save" />{updateMutation.isPending ? 'Saving…' : 'Save'}</button>
                </SheetActions>
              </Sheet>
            </form>
          )}

          <GroupBox legend="Details">
            <dl className="info-list detail-facts">
              <div className="info-row"><dt>Source</dt><dd><a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-link" data-testid="link-original-url">{sourceHost(item.sourceUrl)}<PixelIcon name="arrowUpRight" /></a></dd></div>
              <div className="info-row"><dt>Contributor</dt><dd>{item.contributor || '—'}</dd></div>
              <div className="info-row"><dt>Added</dt><dd>{new Date(item.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</dd></div>
              {facetRows.map(([label, value]) => <div className="info-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </GroupBox>
          <GroupBox legend="Tags" dotted>
            <div data-testid="detail-tags">
              <TagList tags={item.tags ?? []} testId="item-tags" getTagHref={getCatalogTagFilterHref} />
            </div>
          </GroupBox>
        </div>
      </div>
      <section className="detail-section detail-related" aria-labelledby="heading-related-items" data-testid="related-items">
        <h2 id="heading-related-items" className="t-title-l">Related entries</h2>
        {relatedItemsLoading && relatedItems.length === 0 ? (
          <p className="field-hint" role="status">Looking for entries with shared tags…</p>
        ) : relatedItems.length > 0 ? (
          <>
            <div className="image-wall related-item-grid">
              {relatedItems.map((relatedItem) => (
                <Link
                  key={relatedItem.id}
                  href={`/items/${relatedItem.id}`}
                  className="tile related-item"
                  title={relatedItem.title}
                  data-testid={`related-item-${relatedItem.id}`}
                >
                  <span className="tile-media">
                    <ItemThumbnail item={relatedItem} alt={`Thumbnail for ${relatedItem.title}`} />
                  </span>
                  <span className="tile-meta">
                    <span className="meta-pill"><CategoryIcon shelf={relatedItem.category} groupId={shelfGroupId(relatedItem.category)} iconId={shelfIconId(relatedItem.category)} className="pixel-icon--sm" />{relatedItem.category}</span>
                  </span>
                  <span className="tile-caption">
                    <span className="tile-title">{relatedItem.title}</span>
                  </span>
                </Link>
              ))}
            </div>
            {relatedItemsFailed && <p className="field-hint" role="status">Some related entries could not be checked.</p>}
          </>
        ) : relatedItemsFailed ? (
          <div className="inline-error" role="status">
            Related entries are unavailable right now.
            <button type="button" onClick={() => { void Promise.all([categoriesQuery.refetch(), ...relatedQueries.map((query) => query.refetch())]); }} data-testid="button-retry-related-items">Retry</button>
          </div>
        ) : (
          <p className="field-hint">No related entries match this entry’s tags, shelf, or details yet.</p>
        )}
      </section>
    </main>
  );
}
