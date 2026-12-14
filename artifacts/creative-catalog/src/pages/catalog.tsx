import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'wouter';
import { Check, ChevronLeft, ChevronRight, CloudOff, ExternalLink, Images, LayoutGrid, List, Plus, RotateCw, SearchX, SlidersHorizontal, X } from 'lucide-react';
import {
  getGetCatalogItemsQueryKey,
  useGetCatalogCategories,
  useGetCatalogItems,
  useGetCatalogSummary,
  useGetCatalogTags,
} from '@workspace/api-client-react';
import type { CatalogItem } from '@workspace/api-client-react';
import { AppBar } from '@/components/app-bar';
import { ItemThumbnail, isGifUrl, sourceHost } from '@/components/catalog-media';
import { TagList, TagPicker, prettyTag } from '@/components/catalog-tags';
import { getCatalogBrowseStateForReturn, rememberCatalogItemOrigin, saveCatalogBrowseState } from '@/lib/catalog-browse-history';
import {
  getCatalogItemsQueryParams,
  getCatalogPageState,
  parseCatalogUrlState,
  resolveLegacyCatalogShelf,
  serializeCatalogUrlState,
  type CatalogUrlState,
} from '@/lib/catalog-pagination';
import { isStaticSite } from '@/lib/static-site';

const pageSize = 48;
const viewStorageKey = 'margin-notes:view';
type ViewMode = 'images' | 'grid' | 'list';
const viewModes: ViewMode[] = ['images', 'grid', 'list'];

function readCatalogUrlState(): { state: CatalogUrlState; hasCatalogParams: boolean } {
  return parseCatalogUrlState(window.location.search);
}

function writeCatalogUrl(state: CatalogUrlState, mode: 'push' | 'replace') {
  const query = serializeCatalogUrlState(state);
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl === currentUrl) return;
  if (mode === 'push') window.history.pushState(window.history.state, '', nextUrl);
  else window.history.replaceState(window.history.state, '', nextUrl);
}

/** Short context line for a thumbnail: shelf · era · source site. */
function tileMeta(item: CatalogItem) {
  const era = item.periods?.[0]
    ?? (item.dateStart != null && item.dateEnd != null && item.dateStart !== item.dateEnd ? `${item.dateStart}–${item.dateEnd}` : item.dateStart ?? item.dateEnd ?? null);
  return [item.category, era, sourceHost(item.sourceUrl)].filter(Boolean).join(' · ');
}

function readViewMode(): ViewMode {
  try {
    const stored = window.localStorage.getItem(viewStorageKey);
    return viewModes.includes(stored as ViewMode) ? stored as ViewMode : 'images';
  } catch {
    return 'images';
  }
}

function LoadingGrid({ view }: { view: ViewMode }) {
  if (view === 'images') return <div className="image-wall" aria-label="Loading catalog" aria-busy="true">
    {Array.from({ length: 18 }, (_, index) => <div className="tile" key={index}><div className="tile-media skeleton" /><div className="skeleton tile-skeleton-text" /></div>)}
  </div>;
  return <div className="card-grid" aria-label="Loading catalog" aria-busy="true">
    {Array.from({ length: 12 }, (_, index) => <div className="skeleton-card" key={index}>
      <div className="skeleton skeleton-media" />
      <div className="skeleton skeleton-text" />
      <div className="skeleton skeleton-text short" />
    </div>)}
  </div>;
}

export default function CatalogPage() {
  const [initialUrlState] = useState(() => readCatalogUrlState());
  const [initialBrowseState] = useState(() => initialUrlState.hasCatalogParams ? null : getCatalogBrowseStateForReturn());
  const [search, setSearch] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.search : initialBrowseState?.search ?? '');
  const [selectedShelfId, setSelectedShelfId] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.selectedShelfId : initialBrowseState?.selectedShelfId ?? '');
  const [legacyCategory, setLegacyCategory] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.legacyCategory : initialBrowseState?.legacyCategory ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>(initialUrlState.hasCatalogParams ? initialUrlState.state.selectedTags : initialBrowseState?.selectedTags ?? []);
  const [page, setPage] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.page : initialBrowseState?.page ?? 0);
  const latestBrowseState = useRef({ search, selectedShelfId, legacyCategory, selectedTags, page });
  const restoredScroll = useRef(false);
  const params = useMemo(
    () => getCatalogItemsQueryParams({ search, selectedShelfId, legacyCategory, selectedTags, page }, pageSize),
    [search, selectedShelfId, legacyCategory, selectedTags, page],
  );
  const itemsQuery = useGetCatalogItems(params, { query: { queryKey: getGetCatalogItemsQueryKey(params) } });
  const categoriesQuery = useGetCatalogCategories();
  const summaryQuery = useGetCatalogSummary();
  const tagsQuery = useGetCatalogTags();
  const items = itemsQuery.data ?? [];
  const visibleItems = items.slice(0, pageSize);
  const hasNextPage = items.length > pageSize;
  const categories = categoriesQuery.data ?? [];
  const totalCount = summaryQuery.data?.totalItems;
  const selectedShelf = categories.find((category) => category.id === selectedShelfId)
    ?? (legacyCategory ? categories.find((category) => [category.name, ...category.legacyNames].includes(legacyCategory)) : undefined);
  const selectedShelfName = selectedShelf?.name ?? legacyCategory;

  useEffect(() => {
    if (categoriesQuery.isLoading || !legacyCategory) return;
    const resolvedState = resolveLegacyCatalogShelf(
      { search, selectedShelfId, legacyCategory, selectedTags, page },
      categories,
    );
    if (resolvedState.selectedShelfId) {
      setSelectedShelfId(resolvedState.selectedShelfId);
      setLegacyCategory('');
    }
  }, [categoriesQuery.isLoading, categories, legacyCategory, search, selectedShelfId, selectedTags, page]);

  useEffect(() => {
    latestBrowseState.current = { search, selectedShelfId, legacyCategory, selectedTags, page };
    saveCatalogBrowseState({ search, selectedShelfId, legacyCategory, selectedTags, page, scrollY: window.scrollY });
    writeCatalogUrl({ search, selectedShelfId, legacyCategory, selectedTags, page }, 'replace');
  }, [search, selectedShelfId, legacyCategory, selectedTags, page]);

  useEffect(() => {
    const restoreFromUrl = () => {
      const { state } = readCatalogUrlState();
      setSearch(state.search);
      setSelectedShelfId(state.selectedShelfId);
      setLegacyCategory(state.legacyCategory);
      setSelectedTags(state.selectedTags);
      setPage(state.page);
    };
    window.addEventListener('popstate', restoreFromUrl);
    return () => window.removeEventListener('popstate', restoreFromUrl);
  }, []);

  const updateFiltersInHistory = (next: CatalogUrlState) => writeCatalogUrl(next, 'push');

  useEffect(() => {
    let frame = 0;
    const persistScroll = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        saveCatalogBrowseState({ ...latestBrowseState.current, scrollY: window.scrollY });
      });
    };
    window.addEventListener('scroll', persistScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', persistScroll);
      if (frame) window.cancelAnimationFrame(frame);
      saveCatalogBrowseState({ ...latestBrowseState.current, scrollY: window.scrollY });
    };
  }, []);

  useEffect(() => {
    if (itemsQuery.isLoading || restoredScroll.current) return;
    restoredScroll.current = true;
    const scrollY = initialBrowseState?.scrollY ?? 0;
    if (scrollY > 0) window.requestAnimationFrame(() => window.scrollTo(0, scrollY));
  }, [itemsQuery.isLoading, initialBrowseState?.scrollY]);

  const rememberItemReturn = (itemId: number) => {
    rememberCatalogItemOrigin(itemId, {
      ...latestBrowseState.current,
      scrollY: window.scrollY,
    });
  };

  const [view, setView] = useState<ViewMode>(readViewMode);
  const [paneOpen, setPaneOpen] = useState(false);

  const changeView = (next: ViewMode) => {
    setView(next);
    try { window.localStorage.setItem(viewStorageKey, next); } catch { /* storage unavailable */ }
  };

  useEffect(() => {
    if (!paneOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setPaneOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paneOpen]);

  const applyFilters = (next: Partial<CatalogUrlState>) => {
    const state = { search, selectedShelfId, legacyCategory, selectedTags, page: 0, ...next };
    updateFiltersInHistory(state);
    setSearch(state.search);
    setSelectedShelfId(state.selectedShelfId);
    setLegacyCategory(state.legacyCategory);
    setSelectedTags(state.selectedTags);
    setPage(state.page);
  };
  const chooseShelf = (shelfId: string) => {
    applyFilters({ selectedShelfId: shelfId, legacyCategory: '' });
    if (window.matchMedia('(max-width: 839px)').matches) setPaneOpen(false);
    window.scrollTo({ top: 0 });
  };
  const goToPage = (nextPage: number) => {
    const nextState = getCatalogPageState({ search, selectedShelfId, legacyCategory, selectedTags, page }, nextPage);
    updateFiltersInHistory(nextState);
    setPage(nextState.page);
    window.scrollTo({ top: 0 });
  };

  const hasShelf = Boolean(selectedShelfId || legacyCategory);
  const hasFilters = Boolean(search.trim() || hasShelf || selectedTags.length);
  const filterCount = (hasShelf ? 1 : 0) + selectedTags.length;
  const knownTotal = search.trim() || selectedTags.length
    ? undefined
    : hasShelf
      ? selectedShelf?.count
      : totalCount;
  const rangeStart = page * pageSize + 1;
  const rangeEnd = page * pageSize + visibleItems.length;
  const resultMeta = itemsQuery.isLoading
    ? 'Loading…'
    : visibleItems.length === 0
      ? 'No results'
      : knownTotal != null && knownTotal <= pageSize
        ? `${knownTotal} ${knownTotal === 1 ? 'item' : 'items'}`
        : `${rangeStart}–${rangeEnd}${knownTotal != null ? ` of ${knownTotal}` : hasNextPage ? '+' : ''} items`;

  return (
    <>
      <AppBar
        search={search}
        onSearchChange={(value) => { writeCatalogUrl({ search: value, selectedShelfId, legacyCategory, selectedTags, page: 0 }, 'replace'); setSearch(value); setPage(0); }}
      />
      <div className="browse">
        <div className={`scrim${paneOpen ? ' open' : ''}`} onClick={() => setPaneOpen(false)} aria-hidden />
        <aside className={`filter-pane${paneOpen ? ' open' : ''}`} aria-label="Filter collection" id="filter-pane">
          <div className="pane-header">
            <h2 className="t-title-l">Filters</h2>
            <button type="button" className="icon-btn state" onClick={() => setPaneOpen(false)} aria-label="Close filters"><X size={22} /></button>
          </div>
          <h2 className="pane-heading">Categories</h2>
          <nav className="nav-list" data-testid="category-shelf-strip" aria-label="Categories">
            <button type="button" className={`nav-item state${!hasShelf ? ' active' : ''}`} aria-current={!hasShelf ? 'true' : undefined} onClick={() => chooseShelf('')} data-testid="filter-category-all">
              <span>All items</span><span className="nav-count">{totalCount ?? ''}</span>
            </button>
            {categoriesQuery.isLoading && Array.from({ length: 8 }, (_, index) => <div key={index} className="skeleton skeleton-nav" data-testid="skeleton-categories" />)}
            {categories.map((category) => (
              <button type="button" key={category.id} className={`nav-item state${selectedShelf?.id === category.id ? ' active' : ''}`} aria-current={selectedShelf?.id === category.id ? 'true' : undefined}
                onClick={() => chooseShelf(category.id)} data-testid={`filter-category-${category.id}`}>
                <span>{category.name}</span><span className="nav-count">{category.count}</span>
              </button>
            ))}
          </nav>
          <hr className="divider" />
          <h2 className="pane-heading">Tags</h2>
          <div style={{ padding: '0 4px' }}>
            {tagsQuery.isLoading ? <div className="skeleton" style={{ height: 160, borderRadius: 12 }} data-testid="skeleton-tag-filters" /> : tagsQuery.isError ? (
              <p className="inline-error" role="status" data-testid="error-tag-filters">
                Tag filters are unavailable.<button type="button" onClick={() => tagsQuery.refetch()} data-testid="button-retry-tags">Retry</button>
              </p>
            ) : <TagPicker selected={selectedTags} suggestions={tagsQuery.data ?? []} onChange={(tags) => applyFilters({ selectedTags: tags })} idPrefix="filter" mode="filter" />}
          </div>
        </aside>

        <main className="browse-main">
          <div className="results-header">
            <div>
              <h1 className="results-title t-headline-s">{selectedShelfName || 'All items'}</h1>
              <p className="results-meta t-body-m" data-testid="text-result-count" aria-live="polite">{resultMeta}</p>
            </div>
            <div className="results-actions">
              <button type="button" className="btn btn-outlined filters-toggle" onClick={() => setPaneOpen(true)} aria-controls="filter-pane" aria-expanded={paneOpen} data-testid="button-open-filters">
                <SlidersHorizontal size={18} /> Filters {filterCount > 0 && <span className="badge">{filterCount}</span>}
              </button>
              <div className="segmented" role="group" aria-label="Layout">
                <button type="button" className="state" aria-pressed={view === 'images'} onClick={() => changeView('images')} data-testid="button-view-images">
                  {view === 'images' ? <Check size={18} /> : <Images size={18} />}<span className="seg-label">Images</span>
                </button>
                <button type="button" className="state" aria-pressed={view === 'grid'} onClick={() => changeView('grid')} data-testid="button-view-grid">
                  {view === 'grid' ? <Check size={18} /> : <LayoutGrid size={18} />}<span className="seg-label">Grid</span>
                </button>
                <button type="button" className="state" aria-pressed={view === 'list'} onClick={() => changeView('list')} data-testid="button-view-list">
                  {view === 'list' ? <Check size={18} /> : <List size={18} />}<span className="seg-label">List</span>
                </button>
              </div>
            </div>
          </div>

          {hasFilters && (
            <div className="active-filters" aria-label="Active filters">
              {search.trim() && (
                <button type="button" className="chip chip-input state" onClick={() => applyFilters({ search: '' })} aria-label={`Remove search ${search.trim()}`} data-testid="chip-search">
                  <span>“{search.trim()}”</span><X size={16} />
                </button>
              )}
              {hasShelf && (
                <button type="button" className="chip chip-input state" onClick={() => applyFilters({ selectedShelfId: '', legacyCategory: '' })} aria-label={`Remove category ${selectedShelfName}`} data-testid="chip-category">
                  <span>{selectedShelfName}</span><X size={16} />
                </button>
              )}
              {selectedTags.map((tag) => (
                <button type="button" key={tag} className="chip chip-input state" onClick={() => applyFilters({ selectedTags: selectedTags.filter((item) => item !== tag) })} aria-label={`Remove ${prettyTag(tag)}`} data-testid={`filter-remove-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>
                  <span>{prettyTag(tag)}</span><X size={16} />
                </button>
              ))}
              <button type="button" className="btn btn-text" onClick={() => applyFilters({ search: '', selectedShelfId: '', legacyCategory: '', selectedTags: [] })} data-testid="filter-clear-tags">Clear all</button>
            </div>
          )}

          {itemsQuery.isLoading ? <LoadingGrid view={view} /> : itemsQuery.isError ? (
            <div className="state-panel error" role="alert">
              <CloudOff size={32} className="state-icon" />
              <h2 className="t-title-l">Couldn’t load the catalog</h2>
              <p>Check your connection and try again.</p>
              <button className="btn" onClick={() => itemsQuery.refetch()} data-testid="button-retry"><RotateCw size={18} /> Try again</button>
            </div>
          ) : items.length === 0 ? (
            <div className="state-panel">
              <SearchX size={32} className="state-icon" />
              <h2 className="t-title-l">{hasFilters ? 'No matches' : 'Nothing here yet'}</h2>
              <p>{hasFilters ? 'Try a different search, category, or tag combination.' : 'Be the first to add a find to the collection.'}</p>
              <div className="state-actions">
                {hasFilters && <button className="btn btn-tonal" onClick={() => applyFilters({ search: '', selectedShelfId: '', legacyCategory: '', selectedTags: [] })} data-testid="button-clear-filters">Clear filters</button>}
                {!isStaticSite && !hasFilters && <Link className="btn" href="/contribute" data-testid="link-first-contribution"><Plus size={18} /> Add an archive</Link>}
              </div>
            </div>
          ) : view === 'images' ? (
            <div className="image-wall">
              {visibleItems.map((item) => (
                <Link key={item.id} href={`/items/${item.id}`} className="tile" onClick={() => rememberItemReturn(item.id)} title={item.title} data-testid={`card-item-${item.id}`}>
                  <span className="tile-media">
                    {item.imageUrl ? <ItemThumbnail item={item} /> : <span className="tile-fallback">{item.title}</span>}
                  </span>
                  <span className="tile-caption">
                    <span className="tile-title">{item.title}</span>
                    {item.imageUrl && isGifUrl(item.imageUrl) && <span className="tile-badge">GIF</span>}
                  </span>
                  <span className="tile-meta" data-testid={`text-item-meta-${item.id}`}>{tileMeta(item)}</span>
                </Link>
              ))}
            </div>
          ) : view === 'grid' ? (
            <div className="card-grid">
              {visibleItems.map((item) => (
                <Link key={item.id} href={`/items/${item.id}`} className="card state" onClick={() => rememberItemReturn(item.id)} data-testid={`card-item-${item.id}`}>
                  <div className="card-media"><ItemThumbnail item={item} /></div>
                  <div className="card-body">
                    <h2 className="card-title" data-testid={`link-item-title-${item.id}`}>{item.title}</h2>
                    <p className="card-supporting"><span>{item.category}</span><span aria-hidden>·</span><span>{sourceHost(item.sourceUrl)}</span></p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="item-list" role="list">
              {visibleItems.map((item) => (
                <div role="listitem" key={item.id} className="list-item state" data-testid={`card-item-${item.id}`}>
                  <Link href={`/items/${item.id}`} className="list-thumb" onClick={() => rememberItemReturn(item.id)} tabIndex={-1} aria-hidden>
                    <ItemThumbnail item={item} size="small" />
                  </Link>
                  <Link href={`/items/${item.id}`} className="list-text" onClick={() => rememberItemReturn(item.id)} data-testid={`link-item-title-${item.id}`}>
                    <span className="list-headline">{item.title}</span>
                    <span className="list-supporting">{item.category} · {sourceHost(item.sourceUrl)}</span>
                  </Link>
                  <div className="list-trailing">
                    <div className="list-tags"><TagList tags={item.tags ?? []} testId={`card-tags-${item.id}`} limit={2} /></div>
                    <a href={item.sourceUrl} className="icon-btn state" target="_blank" rel="noreferrer" aria-label={`Open ${item.title} in a new tab`} data-testid={`link-source-${item.id}`}><ExternalLink size={20} /></a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!itemsQuery.isLoading && !itemsQuery.isError && visibleItems.length > 0 && (page > 0 || hasNextPage) && (
            <nav className="pagination" aria-label="Catalog pages">
              <button className="btn btn-outlined" type="button" onClick={() => goToPage(page - 1)} disabled={page === 0} data-testid="button-previous-page">
                <ChevronLeft size={18} /> Previous
              </button>
              <span className="pagination-label t-label-l" aria-live="polite">Page {page + 1}</span>
              <button className="btn btn-outlined" type="button" onClick={() => goToPage(page + 1)} disabled={!hasNextPage} data-testid="button-next-page">
                Next <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </main>
      </div>
    </>
  );
}
