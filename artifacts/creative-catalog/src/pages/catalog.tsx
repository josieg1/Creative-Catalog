import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'wouter';
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, Layers3, RotateCw } from 'lucide-react';
import {
  getGetCatalogItemsQueryKey,
  useGetCatalogCategories,
  useGetCatalogItems,
  useGetCatalogSummary,
  useGetCatalogTags,
} from '@workspace/api-client-react';
import type { CatalogItem } from '@workspace/api-client-react';
import { TagList, TagPicker } from '@/components/catalog-tags';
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

const coverTones = [
  ['#d9c6a9', '#3d5144'], ['#c9d4c8', '#344a43'], ['#e1b8a5', '#713e36'],
  ['#d1c5d7', '#483f56'], ['#d9d5b4', '#56543a'], ['#c2d2d9', '#3b535d'],
];
const pageSize = 48;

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

function getCoverTone(category: string) {
  const categoryHash = [...category.toLowerCase()].reduce((hash, character) => (
    (hash * 31 + character.charCodeAt(0)) >>> 0
  ), 0);
  return coverTones[categoryHash % coverTones.length];
}

function Cover({ item }: { item: CatalogItem }) {
  const [bg, ink] = getCoverTone(item.category);
  return (
    <div
      className={`cover-placeholder${item.imageUrl ? '' : ' cover-placeholder--fallback'}`}
      style={{ '--cover-bg': bg, '--cover-ink': ink } as CSSProperties}
      role={item.imageUrl ? undefined : 'img'}
      aria-label={item.imageUrl ? undefined : `${item.title}, ${item.category}`}
    >
      {item.imageUrl ? <img src={item.imageUrl} alt={`Cover image for ${item.title}`} loading="lazy" /> : (
        <>
          <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span>
          <span className="cover-title">{item.title.trim() || 'Untitled channel'}</span>
          <span className="cover-category">{item.category}</span>
        </>
      )}
      {item.imageUrl && <span className="cover-category">{item.category}</span>}
    </div>
  );
}

function LoadingGrid() {
  return <div className="item-grid" aria-label="Loading catalog">
    {Array.from({ length: 6 }, (_, index) => <div key={index}>
      <div className="skeleton skeleton-cover" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" style={{ width: '45%', height: 10, marginTop: 9 }} />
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
  const selectedShelfName = categories.find((category) => category.id === selectedShelfId)?.name ?? legacyCategory;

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

  return (
    <main className="page-wrap">
      <section className="catalog-intro">
        <div>
          <div className="eyebrow">A living library of printed curiosities</div>
          <h1 className="catalog-title">Good things<br />worth <em>looking at.</em></h1>
          <p className="intro-copy">A growing index of visual archives, printed matter and rabbit holes — gathered by people who like to look a little closer.</p>
        </div>
        <aside className="overview-stamp" aria-label="Collection overview">
          <div className="eyebrow">The collection, so far</div>
          <div className="stamp-numbers">
            <div><div className="stamp-number" data-testid="text-total-items">{summaryQuery.data?.totalItems ?? '—'}</div><div className="stamp-label">shelves & links</div></div>
            <div><div className="stamp-number" data-testid="text-category-count">{summaryQuery.data?.categoryCount ?? '—'}</div><div className="stamp-label">kinds of things</div></div>
          </div>
        </aside>
      </section>
      <section className="catalog-layout">
        <aside className="category-rail" aria-label="Filter collection">
          <h2 className="rail-heading">Browse by kind</h2>
          <div className="category-shelf-strip" data-testid="category-shelf-strip">
            <button className={`category-button ${!selectedShelfId && !legacyCategory ? 'active' : ''}`} onClick={() => { updateFiltersInHistory({ search, selectedShelfId: '', legacyCategory: '', selectedTags, page: 0 }); setSelectedShelfId(''); setLegacyCategory(''); setPage(0); }} data-testid="filter-category-all">
              <span>All shelves</span><span className="category-count">{totalCount ?? '—'}</span>
            </button>
            {categoriesQuery.isLoading && <div className="skeleton" style={{ height: 110, marginTop: 10 }} data-testid="skeleton-categories" />}
            {categories.map((category) => (
              <button key={category.id} className={`category-button ${selectedShelfId === category.id || (!selectedShelfId && [category.name, ...category.legacyNames].includes(legacyCategory)) ? 'active' : ''}`}
                onClick={() => { updateFiltersInHistory({ search, selectedShelfId: category.id, legacyCategory: '', selectedTags, page: 0 }); setSelectedShelfId(category.id); setLegacyCategory(''); setPage(0); }} data-testid={`filter-category-${category.id}`}>
                <span>{category.name}</span><span className="category-count">{category.count}</span>
              </button>
            ))}
          </div>
          <p style={{ fontSize: 11, lineHeight: 1.7, color: '#8b9087', marginTop: 24 }}>Category is the primary shelf. Tags help you look across shelves.</p>
          <div className="tag-filter-section">
            <h2 className="rail-heading">Refine by tag</h2>
            {tagsQuery.isLoading ? <div className="skeleton" style={{ height: 120 }} data-testid="skeleton-tag-filters" /> : tagsQuery.isError ? (
              <div className="tag-filter-error" role="status" data-testid="error-tag-filters">
                Tag filters are unavailable. <button type="button" onClick={() => tagsQuery.refetch()} data-testid="button-retry-tags">Retry</button>
              </div>
            ) : <TagPicker selected={selectedTags} suggestions={tagsQuery.data ?? []} onChange={(tags) => { updateFiltersInHistory({ search, selectedShelfId, legacyCategory, selectedTags: tags, page: 0 }); setSelectedTags(tags); setPage(0); }} idPrefix="filter" mode="filter" />}
          </div>
        </aside>
        <div className="catalog-main">
          <div className="catalog-tools">
            <label className="search-box">
              <Search size={17} />
              <input type="search" placeholder="Find an archive, object, or idea…" value={search} onChange={(event) => { writeCatalogUrl({ search: event.target.value, selectedShelfId, legacyCategory, selectedTags, page: 0 }, 'replace'); setSearch(event.target.value); setPage(0); }} data-testid="input-search" aria-label="Search catalog" />
            </label>
            <div className="result-count" data-testid="text-result-count">
              {itemsQuery.isLoading ? 'Gathering the shelves' : `${visibleItems.length} shown on page ${page + 1} · ${totalCount ?? '—'} total in collection`}
              {selectedShelfName ? ` / ${selectedShelfName}` : ''}
              {selectedTags.length ? ` · ${selectedTags.length} tag${selectedTags.length === 1 ? '' : 's'}` : ''}
            </div>
          </div>
          {itemsQuery.isLoading ? <LoadingGrid /> : itemsQuery.isError ? (
            <div className="error-panel" role="alert">
              <h2 style={{ fontFamily: 'var(--app-font-serif)', marginTop: 0 }}>The shelves are out of reach.</h2>
              <p>We couldn't load the catalog just now. Give it another try.</p>
              <button className="button" onClick={() => itemsQuery.refetch()} data-testid="button-retry"><RotateCw size={14} /> Try again</button>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Layers3 size={24} color="#c45c3f" />
              <h2>{search || selectedShelfId || legacyCategory || selectedTags.length ? 'Nothing on this shelf yet.' : 'A fresh shelf, waiting.'}</h2>
              <p>{search || selectedShelfId || legacyCategory || selectedTags.length ? 'Try a different search, shelf, or tag combination.' : 'Be the first to add a good find to the collection.'}</p>
              {(search || selectedShelfId || legacyCategory || selectedTags.length > 0) && <button className="button secondary" onClick={() => { updateFiltersInHistory({ search: '', selectedShelfId: '', legacyCategory: '', selectedTags: [], page: 0 }); setSearch(''); setSelectedShelfId(''); setLegacyCategory(''); setSelectedTags([]); setPage(0); }} data-testid="button-clear-filters">Clear filters</button>}
              {!isStaticSite && !search && !selectedShelfId && !legacyCategory && !selectedTags.length && <Link className="button" href="/contribute" data-testid="link-first-contribution">Contribute an archive <ArrowUpRight size={14} /></Link>}
            </div>
          ) : (
            <div className="item-grid">
              {visibleItems.map((item) => (
                <article className="item-card" key={item.id} data-testid={`card-item-${item.id}`}>
                  <Link href={`/items/${item.id}`} className="cover-link" onClick={() => rememberItemReturn(item.id)} data-testid={`link-item-cover-${item.id}`}>
                    <div className="item-cover"><Cover item={item} /></div>
                  </Link>
                  <div className="item-meta">
                    <h2 className="item-title"><Link href={`/items/${item.id}`} onClick={() => rememberItemReturn(item.id)} data-testid={`link-item-title-${item.id}`}>{item.title}</Link></h2>
                    {item.description && <p className="item-description">{item.description}</p>}
                    <TagList tags={item.tags ?? []} testId={`card-tags-${item.id}`} compact />
                    <div className="item-byline"><span>{item.contributor ? `Found by ${item.contributor}` : 'From the open shelves'}</span><span>{item.category}</span></div>
                    <a href={item.sourceUrl} className="link-out" target="_blank" rel="noreferrer" data-testid={`link-source-${item.id}`}>Visit archive <ArrowUpRight size={13} /></a>
                  </div>
                </article>
              ))}
            </div>
          )}
          {!itemsQuery.isLoading && !itemsQuery.isError && visibleItems.length > 0 && (page > 0 || hasNextPage) && (
            <nav className="catalog-pagination" aria-label="Catalog pages">
              <button className="button secondary" type="button" onClick={() => { const nextState = getCatalogPageState({ search, selectedShelfId, legacyCategory, selectedTags, page }, page - 1); updateFiltersInHistory(nextState); setPage(nextState.page); }} disabled={page === 0} data-testid="button-previous-page">
                <ArrowLeft size={14} /> Previous
              </button>
              <span className="pagination-page" aria-live="polite">Page {page + 1}</span>
              <button className="button secondary" type="button" onClick={() => { const nextState = getCatalogPageState({ search, selectedShelfId, legacyCategory, selectedTags, page }, page + 1); updateFiltersInHistory(nextState); setPage(nextState.page); }} disabled={!hasNextPage} data-testid="button-next-page">
                Next <ArrowRight size={14} />
              </button>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
