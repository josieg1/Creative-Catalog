import { useState } from 'react';
import { AppliedTag, ClearAll, demoTags, FilterTrigger, type ViewMode, ViewModeControls } from './SharedControls';
import './_shared.css';

function CountAndTagsSample({ mobile = false }: { mobile?: boolean }) {
  const [tags, setTags] = useState(demoTags);
  const [view, setView] = useState<ViewMode>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const removeTag = (tag: string) => setTags((current) => current.filter((value) => value !== tag));
  const clearAll = () => setTags([]);

  return (
    <section
      className={`filter-sample count-context-sample${mobile ? ' filter-sample--mobile' : ''}`}
      aria-label={mobile ? 'Mobile controls' : 'Desktop controls'}
    >
      <span className="filter-sample-label">{mobile ? 'Mobile · 390px' : 'Desktop · wide row'}</span>
      <h2 className="filter-listing-title">All items</h2>
      <hr className="filter-title-rule" />
      <div
        className="filter-action-row"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('.filter-trigger')) {
            setFiltersOpen((open) => !open);
          }
        }}
      >
        <FilterTrigger count={tags.length} />
        <ViewModeControls value={view} onChange={setView} />
      </div>
      {filtersOpen && (
        <p className="count-context-feedback" role="status">
          {tags.length ? `${tags.length} filters applied to this view.` : 'No filters applied to this view.'}
        </p>
      )}
      <div className="count-context-line" aria-label="Result count and active filters">
        <p className="filter-count">1–48 of 962 items</p>
        {tags.map((tag) => (
          <AppliedTag key={tag} label={tag} onRemove={() => removeTag(tag)} />
        ))}
        {tags.length > 0 && <ClearAll onClick={clearAll} />}
      </div>
    </section>
  );
}

export function CountAndTags() {
  return (
    <main className="filter-comparison count-context-comparison">
      <style>{`
        .count-context-comparison .count-context-line {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--space-related);
          min-width: 0;
          margin-top: var(--space-related);
        }

        .count-context-comparison .count-context-line .filter-count {
          flex: none;
          margin: 0;
          color: var(--color-foreground);
        }

        .count-context-comparison .count-context-line .filter-chip {
          flex: none;
          max-width: 100%;
          min-height: var(--space-inset);
        }

        .count-context-comparison .count-context-line .cc-button {
          flex: none;
          margin-left: auto;
        }

        .count-context-comparison .count-context-feedback {
          margin: var(--space-related) 0 0;
          border-left: 1px dotted var(--color-foreground);
          padding-left: var(--space-related);
          color: var(--color-foreground);
          font: 12px/16px var(--font-mono);
        }

        .count-context-comparison .filter-action-row {
          cursor: default;
        }
      `}</style>
      <header className="filter-comparison-header">
        <h1>Count with tags</h1>
        <p>Count and query state share one compact context line.</p>
      </header>
      <div className="filter-comparison-grid">
        <CountAndTagsSample />
        <CountAndTagsSample mobile />
      </div>
    </main>
  );
}
