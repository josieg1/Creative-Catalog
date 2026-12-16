import assert from 'node:assert/strict';
import test from 'node:test';
import { chunkRelatedTags, selectRelatedCatalogItems } from './catalog-related';

const entry = (
  id: number,
  tags: string[],
  createdAt = '2026-01-01T00:00:00.000Z',
  title = `Entry ${id}`,
  overrides: Record<string, unknown> = {},
) => ({
  id,
  title,
  sourceUrl: `https://source-${id}.test/item`,
  category: 'Other Shelf',
  extraCategories: [] as string[],
  tags,
  topics: [] as string[],
  mediums: [] as string[],
  formats: [] as string[],
  periods: [] as string[],
  dateStart: null as number | null,
  dateEnd: null as number | null,
  places: [] as string[],
  creators: [] as string[],
  sourceType: null as string | null,
  collectionType: null as string | null,
  description: null as string | null,
  createdAt,
  ...overrides,
});

const current = entry(1, ['topic:posters', 'format:images', 'era:1990s'], undefined, 'Poster archive', {
  category: 'Poster Design',
  topics: ['Poster design'],
  formats: ['Image collection'],
  periods: ['1990s'],
  dateStart: 1990,
  dateEnd: 1999,
});

test('returns related entries and excludes the current entry', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(1, ['topic:posters']),
    entry(2, ['topic:posters'], undefined, 'Poster studies'),
    entry(3, ['topic:books'], undefined, 'Books'),
  ]);

  assert.deepEqual(results.map(({ id }) => id), [2]);
});

test('deduplicates candidates and ranks entries with stronger tag and facet overlap first', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(2, ['topic:posters']),
    entry(3, ['topic:posters', 'format:images'], undefined, 'Image posters', {
      topics: ['Poster design'],
      formats: ['Image collection'],
    }),
    entry(2, ['topic:posters', 'format:images']),
  ]);

  assert.deepEqual(results.map(({ id }) => id), [3, 2]);
});

test('uses creators, shelves, places, dates, and text when ranking candidates', () => {
  const specific = entry(2, [], '2026-01-01T00:00:00.000Z', 'Archive entry', {
    category: 'Photography',
    creators: ['Ada Artist'],
    places: ['Mexico City'],
    dateStart: 1994,
    dateEnd: 1998,
    description: 'A photographic study of poster walls.',
  });
  const generic = entry(3, ['source:example'], '2026-03-01T00:00:00.000Z', 'Recent archive', {
    category: 'Other Shelf',
    sourceType: 'Independent website',
  });

  const results = selectRelatedCatalogItems({
    ...current,
    creators: ['Ada Artist'],
    places: ['Mexico City'],
  }, [generic, specific]);

  assert.deepEqual(results.map(({ id }) => id), [2]);
});

test('can recommend same-shelf entries even when an entry has no tags', () => {
  const results = selectRelatedCatalogItems(
    entry(1, [], undefined, 'Poster archive', { category: 'Graphic Design' }),
    [
      entry(2, [], undefined, 'New poster archive', { category: 'Graphic Design' }),
      entry(3, [], undefined, 'Different shelf', { category: 'Photography' }),
    ],
  );

  assert.deepEqual(results.map(({ id }) => id), [2]);
});

test('uses recency and title as stable tie-breakers and respects the result limit', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(4, ['format:images'], '2026-02-01T00:00:00.000Z', 'Zebra'),
    entry(3, ['format:images'], '2026-02-01T00:00:00.000Z', 'Alpha'),
    entry(2, ['format:images'], '2026-03-01T00:00:00.000Z', 'Recent'),
  ], 2);

  assert.deepEqual(results.map(({ id }) => id), [2, 3]);
});

test('returns no results when the limit is zero', () => {
  const candidates = [entry(2, ['topic:posters'])];

  assert.deepEqual(selectRelatedCatalogItems(current, candidates, 0), []);
});

test('groups query tags within the API limit without dropping any tags', () => {
  const tags = Array.from({ length: 25 }, (_, index) => `topic:tag-${index}`);

  assert.deepEqual(chunkRelatedTags(tags), [
    tags.slice(0, 12),
    tags.slice(12, 24),
    tags.slice(24),
  ]);
  assert.deepEqual(chunkRelatedTags([], 12), []);
  assert.deepEqual(chunkRelatedTags(tags, 0), []);
});
