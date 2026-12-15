import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { PixelIcon } from '../components/ui/pixel-icon';
import {
  ALL_ENTRIES,
  DESIGN_SYSTEM,
  NAV_GROUPS,
  OVERVIEW_ENTRY,
  type NavGroup,
} from './registry';

function readHashId(): string {
  const id = new URLSearchParams(window.location.hash.slice(1)).get('page');
  return id && ALL_ENTRIES.some((entry) => entry.id === id) ? id : OVERVIEW_ENTRY.id;
}

type ThemeMode = 'system' | 'light' | 'dark';

function readThemeMode(): ThemeMode {
  const saved = window.localStorage.getItem('creative-catalog-theme-mode');
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

function NavigationItems({
  showOverview,
  groups,
  activeId,
  select,
}: {
  showOverview: boolean;
  groups: NavGroup[];
  activeId: string;
  select: (id: string) => void;
}) {
  return (
    <nav className="cc-navigation" aria-label="Design system navigation">
      {showOverview && (
        <button
          type="button"
          onClick={() => select(OVERVIEW_ENTRY.id)}
          aria-current={OVERVIEW_ENTRY.id === activeId ? 'page' : undefined}
          className={`cc-nav-link ${OVERVIEW_ENTRY.id === activeId ? 'is-active' : ''}`}
        >
          {OVERVIEW_ENTRY.name}
        </button>
      )}
      {groups.map((group) => (
        <section className="cc-nav-group" key={group.name}>
          <p>{group.name}</p>
          {group.entries.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => select(entry.id)}
              aria-current={entry.id === activeId ? 'page' : undefined}
              className={`cc-nav-link ${entry.id === activeId ? 'is-active' : ''}`}
            >
              {entry.name}
            </button>
          ))}
        </section>
      ))}
      {!showOverview && groups.length === 0 && <p className="cc-no-results">No sections match this search.</p>}
    </nav>
  );
}

export function DesignSystemBrowser() {
  const [selectedId, setSelectedId] = useState(readHashId);
  const [query, setQuery] = useState('');
  const [themeMode, setThemeMode] = useState(readThemeMode);
  const [showColumns, setShowColumns] = useState(false);
  const [showBaseline, setShowBaseline] = useState(false);
  const [show8pt, setShow8pt] = useState(false);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const mobileNav = useRef<HTMLDetailsElement>(null);
  const mobileNavSummary = useRef<HTMLElement>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const dark = themeMode === 'system' ? systemDark : themeMode === 'dark';

  useEffect(() => {
    const onHashChange = () => setSelectedId(readHashId());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    preference.addEventListener('change', updateSystemTheme);
    return () => preference.removeEventListener('change', updateSystemTheme);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    window.localStorage.setItem('creative-catalog-theme-mode', themeMode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#ffffff'); // design-check-ignore: browser theme-color meta needs literal colours
  }, [dark, themeMode]);

  const filteredGroups = useMemo(
    () => NAV_GROUPS.map((group) => ({
      ...group,
      entries: group.name.toLowerCase().includes(normalizedQuery)
        ? group.entries
        : group.entries.filter((entry) => `${entry.name} ${entry.description}`.toLowerCase().includes(normalizedQuery)),
    })).filter((group) => group.entries.length > 0),
    [normalizedQuery],
  );

  const active = ALL_ENTRIES.find((entry) => entry.id === selectedId) ?? OVERVIEW_ENTRY;
  const activeGroup = NAV_GROUPS.find((group) => group.entries.some((entry) => entry.id === active.id));
  const ActivePage = active.Page;
  const showOverview = `${OVERVIEW_ENTRY.name} ${OVERVIEW_ENTRY.description}`.toLowerCase().includes(normalizedQuery);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [active.id]);

  const selectPage = (id: string) => {
    setSelectedId(id);
    window.location.hash = new URLSearchParams({ page: id }).toString();
    if (mobileNav.current?.open) {
      mobileNav.current.removeAttribute('open');
      mobileNavSummary.current?.focus();
    }
  };

  return (
    <div className="cc-browser">
      <aside className="cc-sidebar">
        <div className="cc-sidebar-brand">
          <span className="cc-brand-mark"><PixelIcon name="book" /></span>
          <div>
            <p className="cc-brand-wordmark">Creative Catalog</p>
            <p className="cc-brand-subtitle">Design system</p>
          </div>
        </div>
        <label className="cc-sidebar-search">
          <PixelIcon name="search" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search design system"
            placeholder="Search patterns…"
          />
        </label>
        <div className="cc-desktop-navigation">
          <NavigationItems
            showOverview={showOverview}
            groups={filteredGroups}
            activeId={active.id}
            select={selectPage}
          />
        </div>
        <details className="cc-mobile-navigation" ref={mobileNav}>
          <summary ref={mobileNavSummary}>Browse sections <span>{active.name}</span></summary>
          <NavigationItems
            showOverview={showOverview}
            groups={filteredGroups}
            activeId={active.id}
            select={selectPage}
          />
        </details>
        <p className="cc-sidebar-foot">A shared index of visual culture.</p>
      </aside>
      <main className="cc-main">
        <header className="cc-page-header">
          <div className="cc-page-title">
            {active.id === OVERVIEW_ENTRY.id ? (
              <>
                <p className="cc-eyebrow">Visual resource library</p>
                <h1>{DESIGN_SYSTEM.title}</h1>
                <p>{DESIGN_SYSTEM.description}</p>
              </>
            ) : (
              <>
                <p className="cc-eyebrow">{activeGroup?.name}</p>
                <h1>{active.name}</h1>
                <p>{active.description}</p>
              </>
            )}
          </div>
          <div className="cc-header-controls">
            <div className="cc-theme-control" role="group" aria-label="Grid overlays">
              <button
                type="button"
                className="cc-theme-option"
                onClick={() => setShowColumns((value) => !value)}
                aria-pressed={showColumns}
                title="Toggle responsive 12-column layout grid overlay"
              >
                <span className="cc-theme-option-label">12-col</span>
              </button>
              <button
                type="button"
                className="cc-theme-option"
                onClick={() => setShowBaseline((value) => !value)}
                aria-pressed={showBaseline}
                title="Toggle 24px vertical baseline grid overlay"
              >
                <span className="cc-theme-option-label">Baseline</span>
              </button>
              <button
                type="button"
                className="cc-theme-option"
                onClick={() => setShow8pt((value) => !value)}
                aria-pressed={show8pt}
                title="Toggle 8pt spacing grid overlay"
              >
                <span className="cc-theme-option-label">8pt</span>
              </button>
            </div>
            <div className="cc-theme-control" role="group" aria-label="Color appearance">
              {([
                { mode: 'system', label: 'System', icon: <Monitor size={14} aria-hidden="true" /> },
                { mode: 'light', label: 'Light', icon: <Sun size={14} aria-hidden="true" /> },
                { mode: 'dark', label: 'Dark', icon: <Moon size={14} aria-hidden="true" /> },
              ] as const).map(({ mode, label, icon }) => (
                <button
                  key={mode}
                  type="button"
                  className="cc-theme-option"
                  onClick={() => setThemeMode(mode)}
                  aria-label={`Use ${label.toLowerCase()} appearance`}
                  aria-pressed={themeMode === mode}
                  title={`Use ${label.toLowerCase()} appearance`}
                >
                  {icon}<span className="cc-theme-option-label">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </header>
        <div className={`cc-page-content${show8pt ? ' cc-show-grid' : ''}${showBaseline ? ' cc-show-baseline' : ''}`}>
          {showColumns && (
            <div className="cc-col-overlay" aria-hidden="true">
              {Array.from({ length: 12 }, (_, index) => (
                <span key={index} className="cc-col-overlay-track" data-col={index + 1} />
              ))}
            </div>
          )}
          <Suspense fallback={<div className="cc-loading-page" role="status">Loading preview…</div>}>
            <ActivePage />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
