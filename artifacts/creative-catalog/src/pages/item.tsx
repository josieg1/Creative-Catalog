import { useEffect, useState, type CSSProperties, type FormEvent, type MouseEvent } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { ArrowLeft, ArrowUpRight, ExternalLink, Pencil, RotateCw, Save, Trash2, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getGetCatalogCategoriesQueryKey,
  getGetCatalogItemQueryKey,
  getGetCatalogItemsQueryKey,
  getGetCatalogSummaryQueryKey,
  getGetCatalogTagsQueryKey,
  useDeleteCatalogItem,
  useGetCatalogItem,
  useGetCatalogTags,
  useInspectCatalogItem,
  useUpdateCatalogItem,
} from '@workspace/api-client-react';
import type { CatalogItemUpdate, CatalogLinkPreview } from '@workspace/api-client-react';
import { TagList, TagPicker } from '@/components/catalog-tags';
import CatalogFacetEditor, { type CatalogFacetFormValues } from '@/components/catalog-facet-editor';
import { wasOpenedFromCatalog } from '@/lib/catalog-browse-history';
import { isStaticSite } from '@/lib/static-site';

type EditValues = {
  title: string;
  sourceUrl: string;
  category: string;
  imageUrl: string;
  description: string;
  contributor: string;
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
  const handleBackToCatalog = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!wasOpenedFromCatalog(id)) return;
    event.preventDefault();
    window.history.back();
  };
  const queryClient = useQueryClient();
  const itemQuery = useGetCatalogItem(id, { query: { queryKey: getGetCatalogItemQueryKey(id), enabled: Number.isFinite(id) && id > 0 } });
  const updateMutation = useUpdateCatalogItem();
  const inspectMutation = useInspectCatalogItem();
  const deleteMutation = useDeleteCatalogItem();
  const tagsQuery = useGetCatalogTags();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [facets, setFacets] = useState<CatalogFacetFormValues>(emptyFacets);
  const [metadataPreview, setMetadataPreview] = useState<{
    places: string;
    creators: string;
    foundPlaces: string[];
    foundCreators: string[];
  } | null>(null);
  const [metadataError, setMetadataError] = useState('');
  const [values, setValues] = useState<EditValues>({ title: '', sourceUrl: '', category: '', imageUrl: '', description: '', contributor: '' });

  useEffect(() => {
    if (itemQuery.data) {
      const item = itemQuery.data;
      setValues({ title: item.title, sourceUrl: item.sourceUrl, category: item.category, imageUrl: item.imageUrl ?? '', description: item.description ?? '', contributor: item.contributor ?? '' });
      setTags(item.tags ?? []);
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
      queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
    ]);
  };

  const saveChanges = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!values.title.trim() || !values.category.trim() || !/^https?:\/\//i.test(values.sourceUrl.trim())) {
      setError('Add a title, category, and a valid http(s) archive link.');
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
      onError: () => setError('That edit did not save. Please try again.'),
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
        });
      },
      onError: () => setMetadataError('We could not read metadata from this page. Your saved details have not changed.'),
    });
  };

  const removeItem = () => {
    if (!item || !window.confirm(`Remove “${item.title}” from the collection?`)) return;
    deleteMutation.mutate({ id }, {
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCatalogItemsQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogSummaryQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetCatalogTagsQueryKey() }),
        ]);
        setLocation('/');
      },
      onError: () => setError('This entry could not be removed. Please try again.'),
    });
  };

  if (!Number.isFinite(id) || id < 1) return <div className="page-wrap detail-wrap"><div className="error-panel">This shelf entry has an invalid address.</div></div>;
  if (itemQuery.isLoading) return <main className="page-wrap detail-wrap"><Link href="/" className="back-link" onClick={handleBackToCatalog} data-testid="link-back-catalog-loading"><ArrowLeft size={14} /> Back to the shelves</Link><div className="detail-grid"><div className="skeleton skeleton-cover" style={{ height: 430 }} /><div><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line" style={{ height: 45, width: '85%' }} /><div className="skeleton skeleton-line" style={{ height: 90, width: '90%' }} /></div></div></main>;
  if (itemQuery.isError || !item) return <main className="page-wrap detail-wrap"><Link href="/" className="back-link" onClick={handleBackToCatalog} data-testid="link-back-catalog-error"><ArrowLeft size={14} /> Back to the shelves</Link><div className="error-panel"><h2 style={{ fontFamily: 'var(--app-font-serif)', marginTop: 0 }}>We couldn't find that entry.</h2><p>It may have moved, or the link may be out of date.</p><button className="button" onClick={() => itemQuery.refetch()} data-testid="button-retry-item"><RotateCw size={14} /> Try again</button></div></main>;

  return (
    <main className="page-wrap detail-wrap">
      <Link href="/" className="back-link" onClick={handleBackToCatalog} data-testid="link-back-catalog"><ArrowLeft size={14} /> All shelves</Link>
      <div className="detail-grid">
        <div className="detail-art">
          {item.imageUrl ? <img src={item.imageUrl} alt={`Thumbnail for ${item.title}`} /> : (
            <div className="cover-placeholder" style={{ '--cover-bg': '#d9c6a9', '--cover-ink': '#3d5144' } as CSSProperties}>
              <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span><span className="cover-glyph">{item.title.charAt(0).toUpperCase()}</span><span className="cover-category">{item.category}</span>
            </div>
          )}
        </div>
        <div className="detail-content">
          <div className="eyebrow">{item.category} / Catalog entry {String(item.id).padStart(3, '0')}</div>
          <h1 className="detail-title" data-testid="text-item-title">{item.title}</h1>
          {item.description ? <p className="detail-description">{item.description}</p> : <p className="detail-description" style={{ fontSize: 16 }}>A link worth keeping in circulation.</p>}
          <div className="detail-tags" data-testid="detail-tags"><div className="eyebrow">Filed under</div><TagList tags={item.tags ?? []} testId="item-tags" /></div>
          {facetRows.length > 0 && (
            <section className="detail-catalog-facets" aria-label="Structured catalog details" data-testid="detail-catalog-facets">
              <div className="eyebrow">Catalog details</div>
              <dl>{facetRows.map(([label, value]) => <div className="detail-facet-row" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </section>
          )}
          <div className="detail-actions">
            <a href={item.sourceUrl} className="button" target="_blank" rel="noreferrer" data-testid="link-visit-archive">Visit the archive <ExternalLink size={14} /></a>
            {!isStaticSite && <>
            <button className="button secondary" onClick={() => { setEditing((value) => !value); setError(''); }} data-testid="button-edit-item">{editing ? <X size={14} /> : <Pencil size={14} />}{editing ? 'Close edit' : 'Edit entry'}</button>
            <button className="button danger" onClick={removeItem} disabled={deleteMutation.isPending} data-testid="button-delete-item"><Trash2 size={14} />{deleteMutation.isPending ? 'Removing…' : 'Remove'}</button>
            </>}
          </div>
          {error && !editing && <p className="form-error" role="alert">{error}</p>}
          <dl className="detail-facts">
            <div className="fact-row"><dt>Contributor</dt><dd>{item.contributor || 'A friend of the library'}</dd></div>
            <div className="fact-row"><dt>Added to shelves</dt><dd>{new Date(item.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</dd></div>
            <div className="fact-row"><dt>Original link</dt><dd><a href={item.sourceUrl} target="_blank" rel="noreferrer" className="link-out" data-testid="link-original-url">{item.sourceUrl} <ArrowUpRight size={13} /></a></dd></div>
          </dl>
          {editing && (
            <form className="catalog-form" onSubmit={saveChanges} style={{ marginTop: 28 }} data-testid="form-edit-item">
              <div className="eyebrow" style={{ marginBottom: 20 }}>Edit this entry</div>
              <div className="form-field"><label htmlFor="edit-title">Title</label><input id="edit-title" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} maxLength={180} required data-testid="input-edit-title" /></div>
              <div className="form-field"><label htmlFor="edit-url">Archive link</label><input id="edit-url" type="url" value={values.sourceUrl} onChange={(e) => setValues({ ...values, sourceUrl: e.target.value })} required data-testid="input-edit-url" /></div>
              <div className="form-field"><label htmlFor="edit-category">Category</label><input id="edit-category" value={values.category} onChange={(e) => setValues({ ...values, category: e.target.value })} maxLength={80} required data-testid="input-edit-category" /></div>
              <div className="form-field">
                <label>Tags</label>
                <TagPicker selected={tags} suggestions={tagsQuery.data ?? []} onChange={setTags} idPrefix="edit" />
                {tagsQuery.isError && <span className="field-hint" role="status" data-testid="status-edit-tag-suggestions">Existing tag suggestions are unavailable; you can still add your own.</span>}
              </div>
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
                  <div className="eyebrow">Review page metadata</div>
                  <p className="field-hint">Existing details are included. Edit the lists below, then apply them to the form. Nothing is saved until you choose Save changes.</p>
                  <dl className="metadata-found">
                    <div><dt>Creators found on page</dt><dd>{metadataPreview.foundCreators.join(', ') || 'None found'}</dd></div>
                    <div><dt>Places found on page</dt><dd>{metadataPreview.foundPlaces.join(', ') || 'None found'}</dd></div>
                  </dl>
                  <div className="form-field">
                    <label htmlFor="refresh-creators">Creators</label>
                    <input
                      id="refresh-creators"
                      value={metadataPreview.creators}
                      onChange={(event) => setMetadataPreview({ ...metadataPreview, creators: event.target.value })}
                      maxLength={1200}
                      data-testid="input-refresh-creators"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="refresh-places">Places</label>
                    <input
                      id="refresh-places"
                      value={metadataPreview.places}
                      onChange={(event) => setMetadataPreview({ ...metadataPreview, places: event.target.value })}
                      maxLength={960}
                      data-testid="input-refresh-places"
                    />
                  </div>
                  <div className="metadata-review-actions">
                    <button
                      className="button"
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
                      Apply to edit form
                    </button>
                    <button className="button secondary" type="button" onClick={() => setMetadataPreview(null)} data-testid="button-discard-refreshed-metadata">
                      Discard preview
                    </button>
                  </div>
                </section>
              )}
              <div className="form-field"><label htmlFor="edit-image">Thumbnail URL</label><input id="edit-image" type="url" value={values.imageUrl} onChange={(e) => setValues({ ...values, imageUrl: e.target.value })} data-testid="input-edit-image" /></div>
              <div className="form-field"><label htmlFor="edit-description">Description</label><textarea id="edit-description" value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} maxLength={1000} data-testid="input-edit-description" /></div>
              <div className="form-field"><label htmlFor="edit-contributor">Contributor</label><input id="edit-contributor" value={values.contributor} onChange={(e) => setValues({ ...values, contributor: e.target.value })} maxLength={100} data-testid="input-edit-contributor" /></div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button" type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit"><Save size={14} />{updateMutation.isPending ? 'Saving…' : 'Save changes'}</button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
