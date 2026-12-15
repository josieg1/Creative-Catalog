import assert from 'node:assert/strict';
import test from 'node:test';
import type { CatalogItem } from '@workspace/api-client-react';
import { filterCatalogItems } from './static-api';

const item = (id: number, tags: string[]): CatalogItem => ({
  id,
  title: `Entry ${id}`,
  sourceUrl: `https://example.com/${id}`,
  category: 'Print & Paper',
  extraCategories: [],
  tags,
  topics: [],
  mediums: [],
  formats: [],
  periods: [],
  dateStart: null,
  dateEnd: null,
  places: [],
  creators: [],
  sourceType: null,
  collectionType: null,
  createdAt: '2026-01-01T00:00:00.000Z',
});

test('static catalog filtering matches any requested tag across all tag groups', () => {
  const entries = [
    item(1, ['medium:photography']),
    item(2, ['place:new-york']),
    item(3, ['medium:photography', 'place:new-york']),
    item(4, ['topic:typography']),
  ];

  assert.deepEqual(
    filterCatalogItems(entries, { anyTags: ['medium:photography', 'place:new-york'] }).map(({ id }) => id),
    [1, 2, 3],
  );
});

test('static catalog filtering keeps existing all-tags behavior separate', () => {
  const entries = [
    item(1, ['topic:typography', 'format:poster']),
    item(2, ['topic:typography']),
  ];

  assert.deepEqual(
    filterCatalogItems(entries, { tags: ['topic:typography', 'format:poster'] }).map(({ id }) => id),
    [1],
  );
});
