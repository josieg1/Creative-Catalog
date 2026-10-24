import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, Search, Layers3, RotateCw } from 'lucide-react';
import {
  getGetCatalogItemsQueryKey,
  useGetCatalogCategories,
  useGetCatalogItems,
  useGetCatalogSummary,
} from '@workspace/api-client-react';
import type { CatalogItem } from '@workspace/api-client-react';

const coverTones = [
  ['#d9c6a9', '#3d5144'], ['#c9d4c8', '#344a43'], ['#e1b8a5', '#713e36'],
  ['#d1c5d7', '#483f56'], ['#d9d5b4', '#56543a'], ['#c2d2d9', '#3b535d'],
];

function Cover({ item, index }: { item: CatalogItem; index: number }) {
  const [bg, ink] = coverTones[(item.id + index) % coverTones.length];
  return (
    <div className="cover-placeholder" style={{ '--cover-bg': bg, '--cover-ink': ink } as CSSProperties}>
      {item.imageUrl ? <img src={item.imageUrl} alt={`Cover image for ${item.title}`} loading="lazy" /> : (
        <>
          <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span>
          <span className="cover-glyph">{item.title.trim().charAt(0).toUpperCase() || 'M'}</span>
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
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const params = useMemo(() => ({
    ...(selectedCategory ? { category: selectedCategory } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    limit: 500,
  }), [search, selectedCategory]);
  const itemsQuery = useGetCatalogItems(params, { query: { queryKey: getGetCatalogItemsQueryKey(params) } });
  const categoriesQuery = useGetCatalogCategories();
  const summaryQuery = useGetCatalogSummary();
  const items = itemsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const totalCount = summaryQuery.data?.totalItems ?? items.length;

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
        <aside className="category-rail" aria-label="Filter by category">
          <h2 className="rail-heading">Browse by kind</h2>
          <button className={`category-button ${!selectedCategory ? 'active' : ''}`} onClick={() => setSelectedCategory('')} data-testid="filter-category-all">
            <span>All shelves</span><span className="category-count">{totalCount}</span>
          </button>
          {categoriesQuery.isLoading && <div className="skeleton" style={{ height: 110, marginTop: 10 }} />}
          {categories.map((category) => (
            <button key={category.name} className={`category-button ${selectedCategory === category.name ? 'active' : ''}`}
              onClick={() => setSelectedCategory(category.name)} data-testid={`filter-category-${category.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
              <span>{category.name}</span><span className="category-count">{category.count}</span>
            </button>
          ))}
          <p style={{ fontSize: 11, lineHeight: 1.7, color: '#8b9087', marginTop: 24 }}>From deep archives to small printed things, each shelf is shaped by what people find.</p>
        </aside>
        <div className="catalog-main">
          <div className="catalog-tools">
            <label className="search-box">
              <Search size={17} />
              <input type="search" placeholder="Find an archive, object, or idea…" value={search} onChange={(event) => setSearch(event.target.value)} data-testid="input-search" aria-label="Search catalog" />
            </label>
            <div className="result-count" data-testid="text-result-count">{itemsQuery.isLoading ? 'Gathering the shelves' : `${items.length} ${items.length === 1 ? 'entry' : 'entries'}${selectedCategory ? ` / ${selectedCategory}` : ''}`}</div>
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
              <h2>{search || selectedCategory ? 'Nothing on this shelf yet.' : 'A fresh shelf, waiting.'}</h2>
              <p>{search || selectedCategory ? 'Try a different search or browse another category.' : 'Be the first to add a good find to the collection.'}</p>
              {(search || selectedCategory) && <button className="button secondary" onClick={() => { setSearch(''); setSelectedCategory(''); }} data-testid="button-clear-filters">Clear filters</button>}
              {!search && !selectedCategory && <Link className="button" href="/contribute" data-testid="link-first-contribution">Contribute an archive <ArrowUpRight size={14} /></Link>}
            </div>
          ) : (
            <div className="item-grid">
              {items.map((item, index) => (
                <article className="item-card" key={item.id} data-testid={`card-item-${item.id}`}>
                  <Link href={`/items/${item.id}`} className="cover-link" data-testid={`link-item-cover-${item.id}`}>
                    <div className="item-cover"><Cover item={item} index={index} /></div>
                  </Link>
                  <div className="item-meta">
                    <h2 className="item-title"><Link href={`/items/${item.id}`} data-testid={`link-item-title-${item.id}`}>{item.title}</Link></h2>
                    {item.description && <p className="item-description">{item.description}</p>}
                    <div className="item-byline"><span>{item.contributor ? `Found by ${item.contributor}` : 'From the open shelves'}</span><span>{item.category}</span></div>
                    <a href={item.sourceUrl} className="link-out" target="_blank" rel="noreferrer" data-testid={`link-source-${item.id}`}>Visit archive <ArrowUpRight size={13} /></a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
