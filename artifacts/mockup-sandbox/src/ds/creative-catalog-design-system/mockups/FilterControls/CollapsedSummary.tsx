import { useState, type MouseEvent } from 'react';
import { Button } from '@workspace/creative-catalog-design-system/components/ui/button';
import { AppliedTag, ClearAll, demoTags, FilterTrigger, type ViewMode, ViewModeControls } from './SharedControls';
import './_shared.css';

function CollapsedSummarySample({ mobile = false }: { mobile?: boolean }) {
  const [tags, setTags] = useState(demoTags);
  const [view, setView] = useState<ViewMode>('list');
  const [expanded, setExpanded] = useState(false);

  const removeTag = (tag: string) => setTags((current) => current.filter((value) => value !== tag));
  const clearAll = () => setTags([]);

  const handleSampleClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('.filter-trigger')) {
      setExpanded((current) => !current);
    }
  };

  return (
    <section
      className={`filter-sample${mobile ? ' filter-sample--mobile' : ''} collapsed-summary-sample`}
      aria-label={mobile ? 'Mobile controls' : 'Desktop controls'}
      onClick={handleSampleClick}
    >
      <span className="filter-sample-label">{mobile ? 'Mobile · 390px' : 'Desktop · wide row'}</span>
      <h2 className="filter-listing-title">All items</h2>
      <hr className="filter-title-rule" />
      <div className="filter-action-row">
        <FilterTrigger count={tags.length} />
        <ViewModeControls value={view} onChange={setView} />
      </div>
      <div className="collapsed-summary-context">
        {tags.length > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="collapsed-summary-toggle cc-target"
            aria-expanded={expanded}
            aria-controls={mobile ? 'mobile-active-filter-details' : 'desktop-active-filter-details'}
            onClick={() => setExpanded((current) => !current)}
          >
            <span>{tags.length} active filters</span>
            <span className="collapsed-summary-disclosure" aria-hidden="true">{expanded ? '[-]' : '[+]'}</span>
          </Button>
        ) : (
          <span className="collapsed-summary-empty">No active filters</span>
        )}
        <p className="filter-count">1–48 of 962 items</p>
      </div>
      <div
        id={mobile ? 'mobile-active-filter-details' : 'desktop-active-filter-details'}
        className="current-active-filters collapsed-summary-details"
        aria-label="Active filters"
        hidden={!expanded || tags.length === 0}
      >
          <div className="filter-chip-row">
            {tags.map((tag) => <AppliedTag key={tag} label={tag} onRemove={() => removeTag(tag)} />)}
            <ClearAll onClick={clearAll} />
          </div>
      </div>
    </section>
  );
}

export function CollapsedSummary() {
  return (
    <main className="filter-comparison collapsed-summary-comparison">
      <header className="filter-comparison-header">
        <h1>Collapsed tag summary</h1>
        <p>Keep the active selection visible; reveal its details on demand.</p>
      </header>
      <div className="filter-comparison-grid collapsed-summary-grid">
        <CollapsedSummarySample />
        <CollapsedSummarySample mobile />
      </div>
      <style>{`
        .collapsed-summary-grid {
          grid-template-columns: minmax(0, 1fr) 390px;
          gap: var(--space-inset);
        }

        .collapsed-summary-sample {
          min-width: 0;
        }

        .collapsed-summary-context {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space-related);
          min-width: 0;
          margin-top: var(--space-related);
        }

        .collapsed-summary-toggle {
          flex: none;
          gap: var(--space-tight);
        }

        .collapsed-summary-disclosure {
          font-family: var(--font-mono);
        }

        .collapsed-summary-context .filter-count {
          flex: none;
          margin: 0;
        }

        .collapsed-summary-details {
          margin: var(--space-related) 0 0;
        }

        .collapsed-summary-empty {
          font: 12px/16px var(--font-mono);
        }

        @media (max-width: 600px) {
          .collapsed-summary-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}
