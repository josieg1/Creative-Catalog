import { useState } from 'react';
import { AppliedTag, ClearAll, demoTags, FilterTrigger, type ViewMode, ViewModeControls } from './SharedControls';
import './_shared.css';

function CurrentSample({ mobile = false }: { mobile?: boolean }) {
  const [tags, setTags] = useState(demoTags);
  const [view, setView] = useState<ViewMode>('list');

  const removeTag = (tag: string) => setTags((current) => current.filter((value) => value !== tag));
  const clearAll = () => setTags([]);

  return (
    <section className={`filter-sample${mobile ? ' filter-sample--mobile' : ''}`} aria-label={mobile ? 'Mobile controls' : 'Desktop controls'}>
      <span className="filter-sample-label">{mobile ? 'Mobile · 390px' : 'Desktop · wide row'}</span>
      <h2 className="filter-listing-title">All items</h2>
      <hr className="filter-title-rule" />
      <div className="filter-action-row">
        <FilterTrigger count={tags.length} />
        <ViewModeControls value={view} onChange={setView} />
      </div>
      {tags.length > 0 && (
        <div className="current-active-filters" aria-label="Active filters">
          <div className="filter-chip-row">
            {tags.map((tag) => <AppliedTag key={tag} label={tag} onRemove={() => removeTag(tag)} />)}
            <ClearAll onClick={clearAll} />
          </div>
        </div>
      )}
      <p className="filter-count">1–48 of 962 items</p>
    </section>
  );
}

export function Current() {
  return (
    <main className="filter-comparison">
      <header className="filter-comparison-header">
        <h1>Current placement</h1>
        <p>Tags sit below the control buttons.</p>
      </header>
      <div className="filter-comparison-grid">
        <CurrentSample />
        <CurrentSample mobile />
      </div>
    </main>
  );
}
