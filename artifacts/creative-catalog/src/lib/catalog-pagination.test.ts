import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  getCatalogTagFilterHref,
  getCatalogItemsQueryParams,
  getCatalogPageState,
  parseCatalogUrlState,
  resolveLegacyCatalogShelf,
  serializeCatalogUrlState,
} from './catalog-pagination';

describe('catalog page navigation', () => {
  test('keeps search, category, and tags when moving forward and back', () => {
    const initial = {
      search: '  print archive ',
      selectedShelfId: 'libraries',
      legacyCategory: '',
      selectedTags: ['topic:books', 'format:images'],
      page: 0,
    };
    const secondPage = getCatalogPageState(initial, initial.page + 1);

    assert.deepEqual(secondPage, { ...initial, page: 1 });
    assert.deepEqual(getCatalogItemsQueryParams(secondPage, 48), {
      shelfId: 'libraries',
      search: 'print archive',
      tags: ['topic:books', 'format:images'],
      limit: 49,
      offset: 48,
    });

    const firstPageAgain = getCatalogPageState(secondPage, secondPage.page - 1);
    assert.deepEqual(firstPageAgain, initial);
    assert.deepEqual(getCatalogItemsQueryParams(firstPageAgain, 48), {
      shelfId: 'libraries',
      search: 'print archive',
      tags: ['topic:books', 'format:images'],
      limit: 49,
      offset: 0,
    });
  });

  test('does not allow previous-page navigation below the first page', () => {
    assert.equal(getCatalogPageState({
      search: '',
      selectedShelfId: '',
      legacyCategory: '',
      selectedTags: [],
      page: 0,
    }, -1).page, 0);
  });

  test('migrates a legacy shelf-name link to its stable ID after a rename', () => {
    const legacyState = parseCatalogUrlState('?category=Creative+Tools&search=fonts&page=2');
    assert.deepEqual(legacyState.state, {
      search: 'fonts',
      selectedShelfId: '',
      legacyCategory: 'Creative Tools',
      selectedTags: [],
      page: 1,
    });
    assert.deepEqual(getCatalogItemsQueryParams(legacyState.state, 48), {
      category: 'Creative Tools',
      search: 'fonts',
      limit: 49,
      offset: 48,
    });

    const resolvedState = resolveLegacyCatalogShelf(legacyState.state, [{
      id: 'creative-tools',
      name: 'Creative & Digital Tools',
      legacyNames: ['Creative Tools'],
    }]);
    assert.equal(resolvedState.selectedShelfId, 'creative-tools');
    assert.equal(resolvedState.legacyCategory, '');
    assert.equal(serializeCatalogUrlState(resolvedState), 'search=fonts&shelf=creative-tools&page=2');
  });

  test('prefers the stable shelf ID when a link contains both URL forms', () => {
    const parsed = parseCatalogUrlState('?category=Old+Shelf&shelf=stable-shelf');
    assert.equal(parsed.state.selectedShelfId, 'stable-shelf');
    assert.equal(parsed.state.legacyCategory, '');
    assert.equal(serializeCatalogUrlState(parsed.state), 'shelf=stable-shelf');
  });

  test('filters by shelf group when no shelf is selected', () => {
    const parsed = parseCatalogUrlState('?group=print-paper&page=3');
    assert.equal(parsed.hasCatalogParams, true);
    assert.equal(parsed.state.selectedGroupId, 'print-paper');
    assert.deepEqual(getCatalogItemsQueryParams(parsed.state, 48), { groupId: 'print-paper', limit: 49, offset: 96 });
    assert.equal(serializeCatalogUrlState(parsed.state), 'group=print-paper&page=3');
  });

  test('a selected shelf takes precedence over its group', () => {
    const parsed = parseCatalogUrlState('?group=print-paper&shelf=posters');
    assert.equal(parsed.state.selectedGroupId, undefined);
    assert.deepEqual(getCatalogItemsQueryParams(parsed.state, 48), { shelfId: 'posters', limit: 49, offset: 0 });
    assert.equal(serializeCatalogUrlState(parsed.state), 'shelf=posters');
  });

  test('detail tag links load the catalog filtered to the linked tag', () => {
    const href = getCatalogTagFilterHref('topic:graphic-design');
    assert.equal(href, '/?tags=topic%3Agraphic-design');

    const loaded = parseCatalogUrlState(new URL(href, 'https://catalog.example').search);
    assert.equal(loaded.hasCatalogParams, true);
    assert.deepEqual(loaded.state.selectedTags, ['topic:graphic-design']);
    assert.deepEqual(getCatalogItemsQueryParams(loaded.state, 48), {
      tags: ['topic:graphic-design'],
      limit: 49,
      offset: 0,
    });
    assert.equal(serializeCatalogUrlState(loaded.state), 'tags=topic%3Agraphic-design');
  });
});
