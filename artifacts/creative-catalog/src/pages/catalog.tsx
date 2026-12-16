import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Link } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { CategoryIcon } from '@workspace/creative-catalog-design-system/components/ui/category-icon';
import { ChoiceGroup } from '@workspace/creative-catalog-design-system/components/ui/choice-group';
import { GroupBox } from '@workspace/creative-catalog-design-system/components/ui/sheet';
import {
  getGetCatalogItemsQueryKey,
  useGetCatalogCategories,
  useGetCatalogItems,
  useGetCatalogSummary,
  useGetCatalogTags,
} from '@workspace/api-client-react';
import type { CatalogCategory, CatalogItem } from '@workspace/api-client-react';
import { AppBar, openFiltersFlag } from '@/components/app-bar';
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
  getCatalogTagFilterHref,
} from '@/lib/catalog-pagination';
import { isStaticSite } from '@/lib/static-site';
import { copyTextToClipboard, formatArchiveCopyAnnouncement } from '@/lib/copy-to-clipboard';

const pageSize = 48;
const viewStorageKey = 'margin-notes:view';
const sidebarWidthStorageKey = 'creative-catalog:sidebar-width';
const defaultSidebarWidth = 304;
const minSidebarWidth = 240;
const maxSidebarWidth = 480;
type ViewMode = 'grid' | 'list';
const viewModes: ViewMode[] = ['grid', 'list'];

function clampSidebarWidth(width: number) {
  const clamped = Math.min(maxSidebarWidth, Math.max(minSidebarWidth, width));
  return Math.round(clamped / 8) * 8;
}

function readSidebarWidth() {
  try {
    const raw = window.localStorage.getItem(sidebarWidthStorageKey);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) ? clampSidebarWidth(parsed) : defaultSidebarWidth;
  } catch {
    return defaultSidebarWidth;
  }
}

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

/** Context under a listing: the shelf as a pill, then era and source site. */
function ListingMeta({ item, categories }: { item: CatalogItem; categories: CatalogCategory[] }) {
  const era = item.periods?.[0]
    ?? (item.dateStart != null && item.dateEnd != null && item.dateStart !== item.dateEnd ? `${item.dateStart}–${item.dateEnd}` : item.dateStart ?? item.dateEnd ?? null);
  const rest = [era, sourceHost(item.sourceUrl)].filter(Boolean).join(' · ');
  const shelf = categories.find((category) => category.name === item.category || category.legacyNames.includes(item.category));
  return <><span className="meta-pill"><CategoryIcon shelf={item.category} groupId={shelf?.groupId} iconId={shelf?.iconId} className="pixel-icon--sm" /><span className="meta-pill-label">{item.category}</span></span><span className="meta-rest">{rest}</span></>;
}

function readViewMode(): ViewMode {
  try {
    const stored = window.localStorage.getItem(viewStorageKey);
    if (stored === 'images') return 'grid';
    return viewModes.includes(stored as ViewMode) ? stored as ViewMode : 'grid';
  } catch {
    return 'grid';
  }
}

function LoadingGrid({ view }: { view: ViewMode }) {
  if (view === 'grid') return <div className="image-wall" aria-label="Loading catalog" aria-busy="true">
    {Array.from({ length: 16 }, (_, index) => <div className="tile" key={index}><div className="tile-media skeleton" /><div className="skeleton tile-skeleton-text" /></div>)}
  </div>;
  return <div className="item-list" aria-label="Loading catalog" aria-busy="true">
    {Array.from({ length: 12 }, (_, index) => <div className="list-item" key={index}>
      <div className="list-thumb skeleton" />
      <div className="list-text"><div className="skeleton tile-skeleton-text" /></div>
    </div>)}
  </div>;
}

export default function CatalogPage() {
  const [initialUrlState] = useState(() => readCatalogUrlState());
  const [initialBrowseState] = useState(() => initialUrlState.hasCatalogParams ? null : getCatalogBrowseStateForReturn());
  const [search, setSearch] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.search : initialBrowseState?.search ?? '');
  const [selectedShelfId, setSelectedShelfId] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.selectedShelfId : initialBrowseState?.selectedShelfId ?? '');
  const [legacyCategory, setLegacyCategory] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.legacyCategory : initialBrowseState?.legacyCategory ?? '');
  const [selectedGroupId, setSelectedGroupId] = useState((initialUrlState.hasCatalogParams ? initialUrlState.state.selectedGroupId : initialBrowseState?.selectedGroupId) ?? '');
  const [selectedTags, setSelectedTags] = useState<string[]>(initialUrlState.hasCatalogParams ? initialUrlState.state.selectedTags : initialBrowseState?.selectedTags ?? []);
  const [page, setPage] = useState(initialUrlState.hasCatalogParams ? initialUrlState.state.page : initialBrowseState?.page ?? 0);
  const latestBrowseState = useRef({ search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page });
  const restoredScroll = useRef(false);
  const [copyFeedback, setCopyFeedback] = useState<{ itemId: number; copied: boolean; message: string } | null>(null);
  const copyResetTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
  }, []);

  const copyListingArchiveUrl = async (item: Pick<CatalogItem, 'id' | 'title' | 'sourceUrl'>) => {
    if (copyResetTimer.current != null) window.clearTimeout(copyResetTimer.current);
    const copied = await copyTextToClipboard(item.sourceUrl);
    setCopyFeedback({
      itemId: item.id,
      copied,
      message: formatArchiveCopyAnnouncement(item.title, copied),
    });
    if (copied) {
      copyResetTimer.current = window.setTimeout(() => {
        setCopyFeedback((current) => (current?.itemId === item.id && current.copied ? null : current));
      }, 2500);
    }
  };
  const params = useMemo(
    () => getCatalogItemsQueryParams({ search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page }, pageSize),
    [search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page],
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
  // Older API servers send shelves without group info; show them as a flat list instead.
  const hasGroups = categories.length > 0 && categories.every((category) => Boolean(category.groupId));
  const groups = useMemo(() => {
    const byId = new Map<string, { id: string; name: string; count: number; shelves: typeof categories }>();
    if (!hasGroups) return [];
    for (const category of categories) {
      const group = byId.get(category.groupId) ?? { id: category.groupId, name: category.groupName, count: 0, shelves: [] };
      // Newer servers send a de-duplicated group total (entries can sit on several shelves).
      group.count = category.groupCount ?? group.count + category.count;
      group.shelves.push(category);
      byId.set(category.groupId, group);
    }
    return [...byId.values()];
  }, [categories, hasGroups]);
  const selectedGroup = selectedGroupId ? groups.find((group) => group.id === selectedGroupId) : undefined;
  const activeGroupId = (hasGroups ? selectedShelf?.groupId : undefined) ?? selectedGroup?.id ?? '';
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    if (activeGroupId) setExpandedGroups((current) => current.has(activeGroupId) ? current : new Set(current).add(activeGroupId));
  }, [activeGroupId]);
  const toggleGroup = (groupId: string) => setExpandedGroups((current) => {
    const next = new Set(current);
    if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
    return next;
  });

  useEffect(() => {
    if (categoriesQuery.isLoading || !legacyCategory) return;
    const resolvedState = resolveLegacyCatalogShelf(
      { search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page },
      categories,
    );
    if (resolvedState.selectedShelfId) {
      setSelectedShelfId(resolvedState.selectedShelfId);
      setLegacyCategory('');
    }
  }, [categoriesQuery.isLoading, categories, legacyCategory, search, selectedShelfId, selectedGroupId, selectedTags, page]);

  useEffect(() => {
    latestBrowseState.current = { search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page };
    saveCatalogBrowseState({ search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page, scrollY: window.scrollY });
    writeCatalogUrl({ search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page }, 'replace');
  }, [search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page]);

  useEffect(() => {
    const restoreFromUrl = () => {
      const { state } = readCatalogUrlState();
      setSearch(state.search);
      setSelectedShelfId(state.selectedShelfId);
      setLegacyCategory(state.legacyCategory);
      setSelectedGroupId(state.selectedGroupId ?? '');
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
  const [sidebarWidth, setSidebarWidth] = useState<number>(readSidebarWidth);
  const [resizingPane, setResizingPane] = useState(false);
  const [paneOpen, setPaneOpen] = useState(() => {
    try {
      if (window.sessionStorage.getItem(openFiltersFlag) !== '1') return false;
      window.sessionStorage.removeItem(openFiltersFlag);
      return true;
    } catch { return false; }
  });

  const persistSidebarWidth = (next: number) => {
    const snapped = clampSidebarWidth(next);
    setSidebarWidth(snapped);
    try { window.localStorage.setItem(sidebarWidthStorageKey, String(snapped)); } catch { /* storage unavailable */ }
  };

  const onResizerPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizingPane(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  };

  const onResizerPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizingPane) return;
    persistSidebarWidth(event.clientX);
  };

  const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!resizingPane) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setResizingPane(false);
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  };

  const onResizerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); persistSidebarWidth(sidebarWidth - 16); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); persistSidebarWidth(sidebarWidth + 16); }
    else if (event.key === 'Home') { event.preventDefault(); persistSidebarWidth(minSidebarWidth); }
    else if (event.key === 'End') { event.preventDefault(); persistSidebarWidth(maxSidebarWidth); }
    else if (event.key === 'Enter' || event.key === '0') { event.preventDefault(); persistSidebarWidth(defaultSidebarWidth); }
  };

  useEffect(() => () => {
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }, []);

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
    const state = { search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page: 0, ...next };
    updateFiltersInHistory(state);
    setSearch(state.search);
    setSelectedShelfId(state.selectedShelfId);
    setLegacyCategory(state.legacyCategory);
    setSelectedGroupId(state.selectedGroupId ?? '');
    setSelectedTags(state.selectedTags);
    setPage(state.page);
  };
  const chooseGroup = (groupId: string) => {
    applyFilters({ selectedGroupId: groupId, selectedShelfId: '', legacyCategory: '' });
    if (groupId) setExpandedGroups((current) => new Set(current).add(groupId));
    window.scrollTo({ top: 0 });
  };
  const chooseShelf = (shelfId: string) => {
    applyFilters({ selectedShelfId: shelfId, legacyCategory: '', selectedGroupId: '' });
    if (window.matchMedia('(max-width: 839px)').matches) setPaneOpen(false);
    window.scrollTo({ top: 0 });
  };
  const goToPage = (nextPage: number) => {
    const nextState = getCatalogPageState({ search, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page }, nextPage);
    updateFiltersInHistory(nextState);
    setPage(nextState.page);
    window.scrollTo({ top: 0 });
  };

  const hasShelf = Boolean(selectedShelfId || legacyCategory || selectedGroupId);
  const hasFilters = Boolean(search.trim() || hasShelf || selectedTags.length);
  const filterCount = (hasShelf ? 1 : 0) + selectedTags.length;
  const knownTotal = search.trim() || selectedTags.length
    ? undefined
    : hasShelf
      ? (selectedShelf ?? (selectedShelfId || legacyCategory ? undefined : selectedGroup))?.count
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
    <div className="catalog-shell" style={{ '--pane-fixed': `${sidebarWidth}px` } as CSSProperties}>
      <AppBar
        onOpenFilters={() => setPaneOpen(true)}
        filtersOpen={paneOpen}
        search={search}
        onSearchChange={(value) => { writeCatalogUrl({ search: value, selectedShelfId, legacyCategory, selectedGroupId, selectedTags, page: 0 }, 'replace'); setSearch(value); setPage(0); }}
      />
      <div className={`scrim${paneOpen ? ' open' : ''}`} onClick={() => setPaneOpen(false)} aria-hidden />
      <div className="browse cc-panes">
        <aside className={`filter-pane${paneOpen ? ' open' : ''}${resizingPane ? ' resizing' : ''}`} aria-label="Filter collection" id="filter-pane">
          <div className="pane-header">
            <h2 className="pane-brand-wordmark">
              <span className="brand-mark"><PixelIcon name="book" /></span>
              <span>Creative Catalog</span>
            </h2>
            <button type="button" className="icon-btn state" onClick={() => setPaneOpen(false)} aria-label="Close filters"><PixelIcon name="close" /></button>
          </div>
          <div className="pane-toolbar">
            <span className="pane-toolbar-label">
              <PixelIcon name="sliders" />
              <span>Filters</span>
              {filterCount > 0 && <span className="pane-toolbar-count">[{filterCount}]</span>}
            </span>
            {hasFilters && (
              <button
                type="button"
                className="pane-reset"
                onClick={() => applyFilters({ search: '', selectedShelfId: '', legacyCategory: '', selectedGroupId: '', selectedTags: [] })}
              >
                Reset
              </button>
            )}
          </div>
          <div className="pane-sections cc-stack" data-space="group">
            <GroupBox legend="Categories" className="pane-box">
              <nav className="nav-list" data-testid="category-shelf-strip" aria-label="Categories">
                <button type="button" className={`nav-item state cc-target${!hasShelf ? ' active' : ''}`} aria-current={!hasShelf ? 'true' : undefined} onClick={() => chooseShelf('')} data-testid="filter-category-all">
                  <span>All items</span><span className="nav-count">{totalCount ?? ''}</span>
                </button>
                {categoriesQuery.isLoading && Array.from({ length: 6 }, (_, index) => <div key={index} className="skeleton skeleton-nav" data-testid="skeleton-categories" />)}
                {!hasGroups && categories.map((category) => (
                  <button type="button" key={category.id ?? category.name} className={`nav-item state cc-target${selectedShelf?.id === category.id ? ' active' : ''}`} aria-current={selectedShelf?.id === category.id ? 'true' : undefined}
                    onClick={() => chooseShelf(category.id)} data-testid={`filter-category-${category.id}`}>
                    <span><CategoryIcon shelf={category.name} groupId={category.groupId} iconId={category.iconId} />{category.name}</span><span className="nav-count">{category.count}</span>
                  </button>
                ))}
                {groups.map((group) => {
                  const expanded = expandedGroups.has(group.id);
                  const groupSelected = Boolean(selectedGroup) && selectedGroup?.id === group.id && !selectedShelfId && !legacyCategory;
                  return (
                    <div className="nav-group" key={group.id}>
                      <div className="nav-group-row">
                        <button type="button" className={`nav-item state cc-target${groupSelected ? ' active' : ''}${activeGroupId === group.id && !groupSelected ? ' contains-active' : ''}`} aria-current={groupSelected ? 'true' : undefined} onClick={() => chooseGroup(group.id)} data-testid={`filter-group-${group.id}`}>
                          <span><CategoryIcon groupId={group.id} />{group.name}</span><span className="nav-count">{group.count}</span>
                        </button>
                        <button type="button" className="icon-btn state nav-expand cc-target" aria-expanded={expanded} aria-controls={`group-${group.id}`} aria-label={`${expanded ? 'Hide' : 'Show'} shelves in ${group.name}`} onClick={() => toggleGroup(group.id)} data-testid={`toggle-group-${group.id}`}>
                          <PixelIcon name="chevronDown" />
                        </button>
                      </div>
                      {expanded && (
                        <div className="nav-sublist" id={`group-${group.id}`} role="group" aria-label={group.name}>
                          {group.shelves.map((category) => (
                            <button type="button" key={category.id} className={`nav-item nav-subitem state cc-target${selectedShelf?.id === category.id ? ' active' : ''}`} aria-current={selectedShelf?.id === category.id ? 'true' : undefined}
                              onClick={() => chooseShelf(category.id)} data-testid={`filter-category-${category.id}`}>
                              <span><CategoryIcon shelf={category.name} groupId={category.groupId} iconId={category.iconId} />{category.name}</span><span className="nav-count">{category.count}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </GroupBox>

            <GroupBox legend="Tags" dotted className="pane-box">
              <div className="pane-tags">
                {tagsQuery.isLoading ? <div className="skeleton" style={{ height: 160 }} data-testid="skeleton-tag-filters" /> : tagsQuery.isError ? (
                  <p className="inline-error" role="status" data-testid="error-tag-filters">
                    Tag filters are unavailable.<button type="button" onClick={() => tagsQuery.refetch()} data-testid="button-retry-tags">Retry</button>
                  </p>
                ) : <TagPicker selected={selectedTags} suggestions={tagsQuery.data ?? []} onChange={(tags) => applyFilters({ selectedTags: tags })} idPrefix="filter" mode="filter" />}
              </div>
            </GroupBox>
          </div>
          <p className="pane-credit">
            Icons by <a href="https://www.streamlinehq.com/icons/pixel" target="_blank" rel="noreferrer">Streamline</a>,{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
            {' · '}<a href={`${import.meta.env.BASE_URL}design-system/`} data-testid="link-design-system">Design system</a>
          </p>
          <div
            className="pane-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize filter sidebar"
            aria-valuenow={sidebarWidth}
            aria-valuemin={minSidebarWidth}
            aria-valuemax={maxSidebarWidth}
            tabIndex={0}
            title="Drag to resize sidebar (double-click to reset)"
            data-resizing={resizingPane ? 'true' : undefined}
            data-testid="filter-sidebar-resizer"
            onPointerDown={onResizerPointerDown}
            onPointerMove={onResizerPointerMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
            onDoubleClick={() => persistSidebarWidth(defaultSidebarWidth)}
            onKeyDown={onResizerKeyDown}
          >
            <span className="pane-resizer-grip" aria-hidden="true" />
          </div>
        </aside>

        <main className="browse-main cc-page">
          <div className="results-header">
            <div className="results-heading">
              {selectedShelf?.groupId && hasGroups && (
                <nav className="results-crumb" aria-label="Breadcrumb">
                  <button type="button" className="crumb" onClick={() => chooseGroup(selectedShelf.groupId)} data-testid="button-crumb-group">
                    <CategoryIcon groupId={selectedShelf.groupId} className="pixel-icon--sm" />{selectedShelf.groupName}
                  </button>
                </nav>
              )}
              <h1 className="results-title t-headline-s">
                {(selectedShelfName || selectedGroup) && <CategoryIcon shelf={selectedShelfName || null} groupId={selectedShelf?.groupId ?? selectedGroup?.id} iconId={selectedShelf?.iconId} className="results-title-icon" />}
                {selectedShelfName || selectedGroup?.name || 'All items'}
              </h1>
            </div>
          </div>
          <div className="results-controls-row">
            <div className="results-actions">
              <button type="button" className="btn btn-outlined filters-toggle" onClick={() => setPaneOpen(true)} aria-controls="filter-pane" aria-expanded={paneOpen} data-testid="button-open-filters">
                <PixelIcon name="sliders" /> Filters {filterCount > 0 && <span className="badge">{filterCount}</span>}
              </button>
              <ChoiceGroup
                label="Layout"
                value={view}
                onChange={changeView}
                options={[
                  { value: 'grid', label: <><PixelIcon name="grid" /><span className="seg-label">Grid</span></>, testId: 'button-view-grid' },
                  { value: 'list', label: <><PixelIcon name="list" /><span className="seg-label">List</span></>, testId: 'button-view-list' },
                ]}
              />
            </div>
          </div>

          {hasFilters && (
            <div className="active-filters" aria-label="Active filters">
              {search.trim() && (
                <button type="button" className="chip chip-input state cc-target" onClick={() => applyFilters({ search: '' })} aria-label={`Remove search ${search.trim()}`} data-testid="chip-search">
                  <span>“{search.trim()}”</span><PixelIcon name="close" />
                </button>
              )}
              {hasShelf && (
                <button type="button" className="chip chip-input state cc-target" onClick={() => applyFilters({ selectedShelfId: '', legacyCategory: '', selectedGroupId: '' })} aria-label={`Remove ${selectedShelfName || selectedGroup?.name}`} data-testid="chip-category">
                  <span>{selectedShelfName || selectedGroup?.name}</span><PixelIcon name="close" />
                </button>
              )}
              {selectedTags.map((tag) => (
                <button type="button" key={tag} className="chip chip-input state cc-target" onClick={() => applyFilters({ selectedTags: selectedTags.filter((item) => item !== tag) })} aria-label={`Remove ${prettyTag(tag)}`} data-testid={`filter-remove-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>
                  <span>{prettyTag(tag)}</span><PixelIcon name="close" />
                </button>
              ))}
              <button type="button" className="btn btn-outlined active-filters-clear" onClick={() => applyFilters({ search: '', selectedShelfId: '', legacyCategory: '', selectedGroupId: '', selectedTags: [] })} data-testid="filter-clear-tags">Clear all</button>
            </div>
          )}

          <p className="results-meta t-body-m" data-testid="text-result-count" aria-live="polite">
            {resultMeta}
          </p>

          <p
            className={copyFeedback && !copyFeedback.copied ? 'inline-error copy-feedback' : copyFeedback ? 'field-hint copy-feedback' : 'sr-only'}
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-testid="status-copy-listing-link"
          >
            {copyFeedback?.message ?? ''}
          </p>

          {itemsQuery.isLoading ? <LoadingGrid view={view} /> : itemsQuery.isError ? (
            <div className="state-panel error" role="alert">
              <PixelIcon name="cloudOff" className="state-icon pixel-icon--lg" />
              <h2 className="t-title-l">Couldn’t load the catalog</h2>
              <p>Check your connection and try again.</p>
              <button className="btn" onClick={() => itemsQuery.refetch()} data-testid="button-retry"><PixelIcon name="refresh" /> Try again</button>
            </div>
          ) : items.length === 0 ? (
            <div className="state-panel">
              <PixelIcon name="searchRemove" className="state-icon pixel-icon--lg" />
              <h2 className="t-title-l">{hasFilters ? 'No matches' : 'Nothing here yet'}</h2>
              <p>{hasFilters ? 'Try a different search, category, or tag combination.' : 'Be the first to add a find to the collection.'}</p>
              <div className="state-actions">
                {hasFilters && <button className="btn btn-tonal" onClick={() => applyFilters({ search: '', selectedShelfId: '', legacyCategory: '', selectedGroupId: '', selectedTags: [] })} data-testid="button-clear-filters">Clear filters</button>}
                {!isStaticSite && !hasFilters && <Link className="btn" href="/contribute" data-testid="link-first-contribution"><PixelIcon name="plus" /> Add an archive</Link>}
              </div>
            </div>
          ) : view === 'grid' ? (
            <div className="image-wall">
              {visibleItems.map((item) => {
                const isCopied = copyFeedback?.itemId === item.id && copyFeedback.copied;
                return (
                  <article key={item.id} className="tile" data-testid={`card-item-${item.id}`}>
                    <Link href={`/items/${item.id}`} className="tile-link" onClick={() => rememberItemReturn(item.id)} title={item.title} data-testid={`link-item-title-${item.id}`}>
                      <span className="tile-media">
                        {item.imageUrl ? <ItemThumbnail item={item} /> : <span className="tile-fallback">{item.title}</span>}
                      </span>
                      <span className="tile-meta" data-testid={`text-item-meta-${item.id}`}><ListingMeta item={item} categories={categories} /></span>
                      <span className="tile-caption">
                        <span className="tile-title"><span className="title-ink">{item.title}</span></span>
                        {item.imageUrl && isGifUrl(item.imageUrl) && <span className="tile-badge">GIF</span>}
                      </span>
                    </Link>
                    <div className="tile-actions">
                      <button
                        type="button"
                        className="btn btn-outlined tile-copy-btn cc-target"
                        onClick={() => { void copyListingArchiveUrl(item); }}
                        aria-label={isCopied ? `Archive link copied for ${item.title}` : `Copy archive link for ${item.title}`}
                        title={isCopied ? 'Archive link copied' : 'Copy archive link'}
                        data-testid={`button-copy-source-${item.id}`}
                      >
                        <PixelIcon name={isCopied ? 'check' : 'link'} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="item-list" role="list">
              {visibleItems.map((item) => {
                const isCopied = copyFeedback?.itemId === item.id && copyFeedback.copied;
                return (
                  <div role="listitem" key={item.id} className="list-item state" data-testid={`card-item-${item.id}`}>
                    <Link href={`/items/${item.id}`} className="list-thumb" onClick={() => rememberItemReturn(item.id)} tabIndex={-1} aria-hidden>
                      <ItemThumbnail item={item} size="small" />
                    </Link>
                    <Link href={`/items/${item.id}`} className="list-text" onClick={() => rememberItemReturn(item.id)} data-testid={`link-item-title-${item.id}`}>
                      <span className="list-headline"><span className="title-ink">{item.title}</span></span>
                      <span className="list-supporting"><ListingMeta item={item} categories={categories} /></span>
                    </Link>
                    <div className="list-trailing">
                      <div className="list-tags"><TagList tags={item.tags ?? []} testId={`card-tags-${item.id}`} limit={2} getTagHref={getCatalogTagFilterHref} /></div>
                      <button
                        type="button"
                        className="icon-btn state cc-target"
                        onClick={() => { void copyListingArchiveUrl(item); }}
                        aria-label={`Copy archive link for ${item.title}`}
                        title={isCopied ? 'Archive link copied' : 'Copy archive link'}
                        data-testid={`button-copy-source-${item.id}`}
                      >
                        <PixelIcon name={isCopied ? 'check' : 'link'} />
                      </button>
                      <a href={item.sourceUrl} className="icon-btn state cc-target" target="_blank" rel="noreferrer" aria-label={`Open ${item.title} in a new tab`} data-testid={`link-source-${item.id}`}><PixelIcon name="arrowUpRight" /></a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!itemsQuery.isLoading && !itemsQuery.isError && visibleItems.length > 0 && (page > 0 || hasNextPage) && (
            <nav className="pagination" aria-label="Catalog pages">
              <button className="btn btn-outlined" type="button" onClick={() => goToPage(page - 1)} disabled={page === 0} data-testid="button-previous-page">
                <PixelIcon name="chevronLeft" /> Previous
              </button>
              <span className="pagination-label t-label-l" aria-live="polite">Page {page + 1}</span>
              <button className="btn btn-outlined" type="button" onClick={() => goToPage(page + 1)} disabled={!hasNextPage} data-testid="button-next-page">
                Next <PixelIcon name="chevronRight" />
              </button>
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
