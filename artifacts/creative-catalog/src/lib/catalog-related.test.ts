import assert from 'node:assert/strict';
import test from 'node:test';
import { chunkRelatedTags, selectRelatedCatalogItems } from './catalog-related';

const current = {
  id: 1,
  tags: ['topic:posters', 'format:images', 'era:1990s'],
};

const entry = (id: number, tags: string[], createdAt = '2026-01-01T00:00:00.000Z', title = `Entry ${id}`) => ({
  id,
  tags,
  createdAt,
  title,
});

test('returns other entries that share at least one tag and excludes the current entry', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(1, ['topic:posters']),
    entry(2, ['topic:posters']),
    entry(3, ['topic:books']),
  ]);

  assert.deepEqual(results.map(({ id }) => id), [2]);
});

test('deduplicates candidates and ranks entries with more shared tags first', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(2, ['topic:posters']),
    entry(3, ['topic:posters', 'format:images']),
    entry(2, ['topic:posters', 'format:images']),
  ]);

  assert.deepEqual(results.map(({ id }) => id), [2, 3]);
});

test('uses recency and title as stable tie-breakers and respects the result limit', () => {
  const results = selectRelatedCatalogItems(current, [
    entry(4, ['format:images'], '2026-02-01T00:00:00.000Z', 'Zebra'),
    entry(3, ['format:images'], '2026-02-01T00:00:00.000Z', 'Alpha'),
    entry(2, ['format:images'], '2026-03-01T00:00:00.000Z', 'Recent'),
  ], 2);

  assert.deepEqual(results.map(({ id }) => id), [2, 3]);
});

test('returns no results when the entry has no tags or the limit is zero', () => {
  const candidates = [entry(2, ['topic:posters'])];

  assert.deepEqual(selectRelatedCatalogItems({ id: 1, tags: [] }, candidates), []);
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
