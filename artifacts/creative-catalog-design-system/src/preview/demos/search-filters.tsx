import { useMemo, useState } from 'react';
import { CatalogSearchFilters, type CatalogViewMode } from '../../components/ui/catalog-search-filters';
import { ResourceCard, type ResourceCardItem } from '../../components/ui/resource-card';
import { EmptyState } from '../../components/ui/feedback-states';
import { Guidelines } from '../parts';

const resources: ResourceCardItem[] = [
  {
    title: 'Fonts In Use',
    category: 'Typography',
    description: 'An independent archive of typography indexed by typeface, format, and topic.',
    era: '1960s–present',
    contributor: 'Mara',
    sourceUrl: 'https://fontsinuse.com/',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:lettering', 'medium:print', 'format:archive'],
  },
  {
    title: 'The Printed Ephemera Index',
    category: 'Ephemera',
    description: 'Tickets, matchbooks, and small printed artifacts kept for their layout details.',
    era: '1950s',
    contributor: 'Inez',
    sourceUrl: 'https://archive.org/',
    tags: ['topic:ephemera', 'medium:paper'],
  },
  {
    title: 'Swiss Poster Collection',
    category: 'Posters',
    description: 'Grid-driven exhibition and cultural posters from Zurich and Basel studios.',
    era: '1958–1974',
    contributor: 'Noah',
    sourceUrl: 'https://emuseum.ch/',
    imageUrl: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:swiss', 'medium:print', 'format:poster'],
  },
];

const categories = [
  { name: 'Typography', count: 62 },
  { name: 'Posters', count: 38 },
  { name: 'Ephemera', count: 24 },
];

const tags = [
  { tag: 'topic:lettering', count: 18 },
  { tag: 'topic:swiss', count: 11 },
  { tag: 'topic:ephemera', count: 9 },
  { tag: 'medium:print', count: 14 },
  { tag: 'medium:paper', count: 11 },
  { tag: 'format:archive', count: 7 },
];

export function SearchFiltersDemo() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [view, setView] = useState<CatalogViewMode>('images');
  const visible = useMemo(() => resources.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${item.title} ${item.description ?? ''} ${item.category}`.toLowerCase().includes(query);
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    const matchesTags = selectedTags.every((tag) => item.tags.includes(tag));
    return matchesSearch && matchesCategory && matchesTags;
  }), [search, selectedCategory, selectedTags]);

  return (
    <div className="cc-demo-stack">
      <CatalogSearchFilters
        search={search}
        onSearchChange={setSearch}
        categories={categories}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        tagSuggestions={tags}
        selectedTags={selectedTags}
        onTagsChange={setSelectedTags}
        resultCount={visible.length}
        view={view}
        onViewChange={setView}
      >
        {visible.length ? (
          view === 'list' ? (
            <div className="cc-resource-list">
              {visible.map((item) => <ResourceCard key={item.title} item={item} variant="list" />)}
            </div>
          ) : (
            <div className="cc-feed" style={{ ['--feed-min' as string]: view === 'images' ? '184px' : '220px' }}>
              {visible.map((item) => <ResourceCard key={item.title} item={item} variant={view === 'images' ? 'tile' : 'card'} />)}
            </div>
          )
        ) : (
          <EmptyState
            title="No matches"
            description="Try another search, shelf, or tag combination."
            actionLabel="Clear filters"
            onAction={() => { setSearch(''); setSelectedCategory(''); setSelectedTags([]); }}
          />
        )}
      </CatalogSearchFilters>
      <Guidelines items={[
        { kind: 'do', text: 'Pair every shelf row with its CategoryIcon and drop the > caret on icon rows so the label keeps its room.' },
        { kind: 'do', text: 'Use ChoiceGroup for switching between Images, Grid, and List views.' },
        { kind: 'do', text: 'Explain that multiple selected tags use AND matching.' },
      ]} />
    </div>
  );
}
