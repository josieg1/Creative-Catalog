import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import CatalogCaptureDialog from '@/components/catalog-capture-dialog';
import { isStaticSite } from '@/lib/static-site';

type Props = {
  /** Controlled search (catalog page). Without it, submitting searches the catalog. */
  search?: string;
  onSearchChange?: (value: string) => void;
  /** Catalog page: on phones the site icon opens the filters drawer. */
  onOpenFilters?: () => void;
  filtersOpen?: boolean;
};

/** Phones and small tablets, where the filters live in a drawer. */
export const compactQuery = '(max-width: 839px)';
/** Set before navigating to the catalog so it opens with the drawer out. */
export const openFiltersFlag = 'creative-catalog:open-filters';

function useCompact() {
  const [compact, setCompact] = useState(() => typeof window !== 'undefined' && window.matchMedia(compactQuery).matches);
  useEffect(() => {
    const media = window.matchMedia(compactQuery);
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return compact;
}

export function AppBar({ search, onSearchChange, onOpenFilters, filtersOpen }: Props) {
  const compact = useCompact();
  const [, setLocation] = useLocation();
  const [draft, setDraft] = useState('');
  const [captureOpen, setCaptureOpen] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const controlled = search !== undefined && onSearchChange !== undefined;
  const value = controlled ? search : draft;
  const setValue = controlled ? onSearchChange : setDraft;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (controlled) return;
    const query = draft.trim();
    setLocation(query ? `/?search=${encodeURIComponent(query)}` : '/');
  };

  // On phones the site icon is the drawer handle; elsewhere it goes home.
  const openDrawer = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!compact) return;
    event.preventDefault();
    if (onOpenFilters) { onOpenFilters(); return; }
    try { window.sessionStorage.setItem(openFiltersFlag, '1'); } catch { /* storage unavailable */ }
    setLocation('/');
  };

  return (
    <header className="app-bar">
      <Link
        href="/"
        className="brand state"
        data-testid="link-home"
        onClick={openDrawer}
        aria-label={compact ? 'Open filters' : 'ccatalog.fun home'}
        {...(compact && onOpenFilters ? { 'aria-controls': 'filter-pane', 'aria-expanded': Boolean(filtersOpen), 'aria-haspopup': 'dialog' as const } : {})}
      >
        <span className="brand-mark"><PixelIcon name="book" /></span>
        <span className="brand-name">ccatalog.fun</span>
      </Link>
      <form className="search-bar" role="search" onSubmit={submit}>
        <PixelIcon name="search" />
        <input
          type="search"
          placeholder="Search archives, topics, creators…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          data-testid="input-search"
          aria-label="Search catalog"
        />
        {value && (
          <button type="button" className="icon-btn state" onClick={() => setValue('')} aria-label="Clear search" data-testid="button-clear-search">
            <PixelIcon name="close" />
          </button>
        )}
      </form>
      <div className="app-bar-actions">
        {!isStaticSite && (
          <>
            <button
              ref={addButtonRef}
              type="button"
              className="app-bar-add"
              onClick={() => setCaptureOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={captureOpen}
              data-testid="button-add-to-shelves"
              aria-label="Add to the catalog"
            >
              <PixelIcon name="plus" /><span className="app-bar-add-label">Add to catalog</span>
            </button>
            <CatalogCaptureDialog open={captureOpen} onOpenChange={setCaptureOpen} returnFocusTo={addButtonRef} />
          </>
        )}
      </div>
    </header>
  );
}
