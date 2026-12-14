import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { getCatalogItemsQueryParams, getCatalogPageState } from './catalog-pagination';

describe('catalog page navigation', () => {
  test('keeps search, category, and tags when moving forward and back', () => {
    const initial = {
      search: '  print archive ',
      selectedCategory: 'Libraries',
      selectedTags: ['topic:books', 'format:images'],
      page: 0,
    };
    const secondPage = getCatalogPageState(initial, initial.page + 1);

    assert.deepEqual(secondPage, { ...initial, page: 1 });
    assert.deepEqual(getCatalogItemsQueryParams(secondPage, 48), {
      category: 'Libraries',
      search: 'print archive',
      tags: ['topic:books', 'format:images'],
      limit: 49,
      offset: 48,
    });

    const firstPageAgain = getCatalogPageState(secondPage, secondPage.page - 1);
    assert.deepEqual(firstPageAgain, initial);
    assert.deepEqual(getCatalogItemsQueryParams(firstPageAgain, 48), {
      category: 'Libraries',
      search: 'print archive',
      tags: ['topic:books', 'format:images'],
      limit: 49,
      offset: 0,
    });
  });

  test('does not allow previous-page navigation below the first page', () => {
    assert.equal(getCatalogPageState({
      search: '',
      selectedCategory: '',
      selectedTags: [],
      page: 0,
    }, -1).page, 0);
  });
});
