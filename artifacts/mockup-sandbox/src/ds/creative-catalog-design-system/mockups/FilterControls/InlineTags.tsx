import { useState } from 'react';
import { AppliedTag, ClearAll, demoTags, FilterTrigger, type ViewMode, ViewModeControls } from './SharedControls';
import './_shared.css';

function InlineSample({ mobile = false }: { mobile?: boolean }) {
  const [tags, setTags] = useState(demoTags);
  const [view, setView] = useState<ViewMode>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const removeTag = (tag: string) => setTags((current) => current.filter((value) => value !== tag));
  const clearAll = () => setTags([]);
  const filterTrigger = (
    <div
      className="inline-filter-trigger"
      onClick={() => setFiltersOpen((current) => !current)}
    >
      <FilterTrigger count={tags.length} />
    </div>
  );

  return (
    <section
      className={`filter-sample inline-sample${mobile ? ' filter-sample--mobile inline-sample--mobile' : ''}`}
      aria-label={mobile ? 'Mobile controls at 390 pixels' : 'Desktop controls'}
    >
      <span className="filter-sample-label">{mobile ? 'Mobile · 390px' : 'Desktop · wide row'}</span>
      <h2 className="filter-listing-title">All items</h2>
      <hr className="filter-title-rule" />

      <div className="inline-control-row">
        {filterTrigger}
        {tags.length > 0 && (
          <div className="inline-active-filters" aria-label="Active filters">
            <div className="filter-chip-row">
              {tags.map((tag) => (
                <AppliedTag key={tag} label={tag} onRemove={() => removeTag(tag)} />
              ))}
              <ClearAll onClick={clearAll} />
            </div>
          </div>
        )}
        <div className="inline-view-controls">
          <ViewModeControls value={view} onChange={setView} />
        </div>
      </div>

      {filtersOpen && (
        <p className="inline-filter-status" role="status">
          Filter controls open · {tags.length} active {tags.length === 1 ? 'filter' : 'filters'}
        </p>
      )}
      <p className="filter-count">1–48 of 962 items</p>

      <style>{`
        .inline-sample .inline-control-row {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: var(--space-related);
          min-width: 0;
        }

        .inline-sample .inline-filter-trigger,
        .inline-sample .inline-view-controls {
          display: flex;
          flex: none;
          align-items: center;
          min-width: 0;
        }

        .inline-sample .inline-active-filters {
          min-width: 0;
        }

        .inline-sample .filter-chip-row {
          gap: var(--space-related);
          align-items: center;
        }

        .inline-sample .filter-chip {
          min-width: 0;
          min-height: var(--space-inset);
        }

        .inline-sample .inline-active-filters .cc-button {
          flex: none;
          margin-left: 0;
        }

        .inline-sample .inline-filter-status {
          margin: var(--space-related) 0 0;
          border: 1px solid var(--color-border);
          padding: var(--space-related);
          color: var(--color-foreground);
          font: 12px/16px var(--font-mono);
        }

        .inline-sample .filter-count {
          margin: var(--space-related) 0 0;
        }

        .inline-sample--mobile {
          width: 390px;
          max-width: 100%;
        }

        .inline-sample--mobile .inline-control-row {
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: center;
          row-gap: var(--space-related);
        }

        .inline-sample--mobile .inline-filter-trigger {
          grid-column: 1;
          grid-row: 1;
        }

        .inline-sample--mobile .inline-view-controls {
          grid-column: 2;
          grid-row: 1;
        }

        .inline-sample--mobile .inline-active-filters {
          grid-column: 1 / -1;
          grid-row: 2;
        }

        .inline-sample--mobile .filter-chip-row {
          gap: var(--space-related);
        }

        .inline-sample--mobile .filter-chip {
          min-height: var(--space-inset);
          white-space: normal;
        }

        @media (max-width: 600px) {
          .inline-sample--mobile {
            width: 100%;
          }
        }
      `}</style>
    </section>
  );
}

export function InlineTags() {
  return (
    <main className="filter-comparison inline-tags-comparison">
      <header className="filter-comparison-header">
        <h1>Tags beside Filters</h1>
        <p>Active chips share the results control row.</p>
      </header>
      <div className="filter-comparison-grid">
        <InlineSample />
        <InlineSample mobile />
      </div>
    </main>
  );
}
