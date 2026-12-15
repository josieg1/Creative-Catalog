import { PixelIcon } from './pixel-icon';
import { CategoryIcon } from './category-icon';
import type { ReactNode } from 'react';
import { Input } from './input';
import { ChoiceGroup } from './choice-group';
import { GroupBox } from './sheet';
import { Button } from './button';
import { TagPicker, prettyTag } from './catalog-tags';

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
  const filterCount = (selectedCategory ? 1 : 0) + selectedTags.length;
  const hasFilters = Boolean(search.trim() || filterCount > 0);
  return (
    <section className="cc-catalog-browser cc-panes" aria-label="Browse the collection">
      <aside className="cc-filter-rail cc-stack" data-space="group">
        <div className="cc-filter-toolbar">
          <span className="cc-filter-toolbar-label">
            <PixelIcon name="sliders" className="pixel-icon--sm" />
            <span>Filters</span>
            {filterCount > 0 && <strong>[{filterCount}]</strong>}
          </span>
          {hasFilters && (
            <button
              type="button"
              className="cc-filter-reset"
              onClick={() => { onSearchChange(''); onCategoryChange(''); onTagsChange([]); }}
            >
              Reset
            </button>
          )}
        </div>
        <GroupBox legend="Categories" className="cc-filter-box">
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
        </GroupBox>
        <GroupBox legend="Tags" dotted className="cc-filter-box">
          <TagPicker
            selected={selectedTags}
            suggestions={tagSuggestions}
            onChange={onTagsChange}
            idPrefix="catalog-preview"
            mode="filter"
          />
        </GroupBox>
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
        {hasFilters && (
          <div className="cc-active-filters" aria-label="Active filters">
            {search.trim() && <button type="button" onClick={() => onSearchChange('')} aria-label="Remove search">“{search.trim()}” <PixelIcon name="close" /></button>}
            {selectedCategory && <button type="button" onClick={() => onCategoryChange('')} aria-label={`Remove ${selectedCategory}`}>{selectedCategory} <PixelIcon name="close" /></button>}
            {selectedTags.map((tag) => <button type="button" key={tag} onClick={() => onTagsChange(selectedTags.filter((value) => value !== tag))} aria-label={`Remove ${prettyTag(tag)}`}>{prettyTag(tag)} <PixelIcon name="close" /></button>)}
            <Button type="button" variant="outline" size="sm" className="cc-active-filters-clear" onClick={() => { onSearchChange(''); onCategoryChange(''); onTagsChange([]); }}>Clear all</Button>
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
