import { PixelIcon } from './pixel-icon';
import { CategoryIcon } from './category-icon';
import type { ReactNode } from 'react';
import { Input } from './input';
import { ChoiceGroup } from './choice-group';
import { TagPicker } from './catalog-tags';

export type CatalogCategory = { name: string; count: number; groupId?: string };
export type CatalogTagSuggestion = { tag: string; count: number };
export type CatalogViewMode = 'images' | 'grid' | 'list';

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
  view?: CatalogViewMode;
  onViewChange?: (view: CatalogViewMode) => void;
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
  view = 'images',
  onViewChange,
  children,
}: Props) {
  return (
    <section className="cc-catalog-browser cc-panes" aria-label="Browse the collection">
      <aside className="cc-filter-rail cc-pane--ruled">
        <h3>Categories</h3>
        <div className="cc-category-list">
          <button
            type="button"
            className={!selectedCategory ? 'is-active' : ''}
            aria-pressed={!selectedCategory}
            onClick={() => onCategoryChange('')}
          >
            <span>All items</span>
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
              <span className="cc-category-label">
                <CategoryIcon shelf={category.name} groupId={category.groupId} className="pixel-icon--sm" />
                {category.name}
              </span>
              <span>{category.count}</span>
            </button>
          ))}
        </div>
        <div className="cc-filter-tags">
          <h3>Tags</h3>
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
            <PixelIcon name="search" />
            <Input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search archives, topics, creators…"
              aria-label="Search catalog"
            />
          </label>
          <div className="cc-cluster" data-space="related">
            <div className="cc-result-count" aria-live="polite">
              {resultCount} {resultCount === 1 ? 'item' : 'items'}
              {selectedCategory ? ` · ${selectedCategory}` : ''}
              {selectedTags.length ? ` · ${selectedTags.length} tag${selectedTags.length === 1 ? '' : 's'}` : ''}
            </div>
            {onViewChange && (
              <ChoiceGroup
                label="Layout"
                size="sm"
                value={view}
                onChange={onViewChange}
                options={[
                  { value: 'images', label: <><PixelIcon name="image" />Images</> },
                  { value: 'grid', label: <><PixelIcon name="grid" />Grid</> },
                  { value: 'list', label: <><PixelIcon name="list" />List</> },
                ]}
              />
            )}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
