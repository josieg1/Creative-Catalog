import { useMemo, useState } from 'react';
import { CatalogSearchFilters } from '../../components/ui/catalog-search-filters';
import { ResourceCard, type ResourceCardItem } from '../../components/ui/resource-card';
import { Button } from '../../components/ui/button';
import { Guidelines } from '../parts';

const resources: ResourceCardItem[] = [
  {
    title: 'The Printed Ephemera Archive',
    category: 'Ephemera',
    description: 'A collection of everyday printed things, saved for the details you might otherwise miss.',
    contributor: 'Mara',
    sourceUrl: 'https://archive.org/',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:graphic-design', 'medium:paper', 'format:archive'],
    index: '018',
  },
  {
    title: 'A Small Index of Book Covers',
    category: 'Archives',
    description: 'A thoughtful visual index for people who collect and compare printed matter.',
    contributor: 'Inez',
    sourceUrl: 'https://archive.org/',
    tags: ['topic:publishing', 'medium:print'],
    index: '024',
  },
  {
    title: 'The Shape of a Poster',
    category: 'Collections',
    description: 'Color, lettering, and small traces of the hands that made each sheet.',
    contributor: 'Noah',
    sourceUrl: 'https://archive.org/',
    imageUrl: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1000&q=80',
    tags: ['topic:graphic-design', 'medium:paper'],
    index: '031',
  },
];

const categories = [
  { name: 'Archives', count: 12 },
  { name: 'Collections', count: 8 },
  { name: 'Ephemera', count: 5 },
];

const tags = [
  { tag: 'topic:graphic-design', count: 18 },
  { tag: 'topic:publishing', count: 9 },
  { tag: 'medium:paper', count: 14 },
  { tag: 'medium:print', count: 11 },
  { tag: 'format:archive', count: 7 },
];

export function SearchFiltersDemo() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const visible = useMemo(() => resources.filter((item) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${item.title} ${item.description} ${item.category}`.toLowerCase().includes(query);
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
      >
        {visible.length ? (
          <div className="cc-resource-grid cc-resource-grid--compact">
            {visible.map((item) => <ResourceCard key={item.title} item={item} />)}
          </div>
        ) : (
          <div className="cc-empty-state" role="status">
            <p className="cc-eyebrow">No matches</p>
            <h3>Nothing on this shelf yet.</h3>
            <p>Try another search, category, or tag combination.</p>
            <Button variant="secondary" onClick={() => { setSearch(''); setSelectedCategory(''); setSelectedTags([]); }}>
              Clear filters
            </Button>
          </div>
        )}
      </CatalogSearchFilters>
      <Guidelines items={[
        { kind: 'do', text: 'Make the active shelf and selected tags visible, and keep result context beside search.' },
        { kind: 'do', text: 'Explain whether multiple tags use AND or OR matching; this source uses AND.' },
      ]} />
    </div>
  );
}
