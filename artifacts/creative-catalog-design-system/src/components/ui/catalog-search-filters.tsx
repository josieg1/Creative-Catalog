import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { Input } from './input';
import { TagPicker } from './catalog-tags';

export type CatalogCategory = { name: string; count: number };
export type CatalogTagSuggestion = { tag: string; count: number };

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  categories: CatalogCategory[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  tagSuggestions: CatalogTagSuggestion[];
  selectedTags: string[];
  onTagsChange: (tags: string[]) => void;
  resultCount: number;
  children?: ReactNode;
};

export function CatalogSearchFilters({
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onCategoryChange,
  tagSuggestions,
  selectedTags,
  onTagsChange,
  resultCount,
  children,
}: Props) {
  return (
    <section className="cc-catalog-browser" aria-label="Browse the collection">
      <aside className="cc-filter-rail">
        <h3>Browse by kind</h3>
        <div className="cc-category-list">
          <button
            type="button"
            className={!selectedCategory ? 'is-active' : ''}
            aria-pressed={!selectedCategory}
            onClick={() => onCategoryChange('')}
          >
            <span>All shelves</span>
            <span>{categories.reduce((total, category) => total + category.count, 0)}</span>
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.name}
              className={selectedCategory === category.name ? 'is-active' : ''}
              aria-pressed={selectedCategory === category.name}
              onClick={() => onCategoryChange(category.name)}
            >
              <span>{category.name}</span>
              <span>{category.count}</span>
            </button>
          ))}
        </div>
        <p className="cc-filter-note">Category is the primary shelf. Tags help you look across shelves.</p>
        <div className="cc-filter-tags">
          <h3>Refine by tag</h3>
          <TagPicker
            selected={selectedTags}
            suggestions={tagSuggestions}
            onChange={onTagsChange}
            idPrefix="catalog-preview"
            mode="filter"
          />
        </div>
      </aside>
      <div className="cc-catalog-results">
        <div className="cc-catalog-tools">
          <label className="cc-search-box">
            <Search size={17} aria-hidden="true" />
            <Input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Find an archive, object, or idea…"
              aria-label="Search catalog"
            />
          </label>
          <div className="cc-result-count" aria-live="polite">
            {resultCount} {resultCount === 1 ? 'resource' : 'resources'}
            {selectedCategory ? ` / ${selectedCategory}` : ''}
            {selectedTags.length ? ` · ${selectedTags.length} tag${selectedTags.length === 1 ? '' : 's'}` : ''}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
