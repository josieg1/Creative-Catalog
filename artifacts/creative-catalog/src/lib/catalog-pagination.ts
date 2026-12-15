export type CatalogUrlState = {
  search: string;
  selectedShelfId: string;
  legacyCategory: string;
  /** Shelf group; only used when no shelf is selected. */
  selectedGroupId?: string;
  selectedTags: string[];
  page: number;
};

export type CatalogShelfOption = {
  id: string;
  name: string;
  legacyNames: string[];
};

const catalogUrlParamNames = ['search', 'shelf', 'group', 'category', 'tags', 'page'];

export function parseCatalogUrlState(search: string): { state: CatalogUrlState; hasCatalogParams: boolean } {
  const params = new URLSearchParams(search);
  const selectedShelfId = params.get('shelf') ?? '';
  const selectedGroupId = selectedShelfId ? '' : params.get('group') ?? '';
  const parsedPage = Number(params.get('page'));
  return {
    hasCatalogParams: catalogUrlParamNames.some((name) => params.has(name)),
    state: {
      search: params.get('search') ?? '',
      selectedShelfId,
      legacyCategory: selectedShelfId || selectedGroupId ? '' : params.get('category') ?? '',
      ...(selectedGroupId ? { selectedGroupId } : {}),
      selectedTags: [...new Set(params.getAll('tags').filter(Boolean))],
      page: Number.isSafeInteger(parsedPage) && parsedPage > 1 ? parsedPage - 1 : 0,
    },
  };
}

export function serializeCatalogUrlState(state: CatalogUrlState): string {
  const params = new URLSearchParams();
  if (state.search.trim()) params.set('search', state.search.trim());
  if (state.selectedShelfId) params.set('shelf', state.selectedShelfId);
  else if (state.selectedGroupId) params.set('group', state.selectedGroupId);
  else if (state.legacyCategory) params.set('category', state.legacyCategory);
  state.selectedTags.forEach((tag) => params.append('tags', tag));
  if (state.page > 0) params.set('page', String(state.page + 1));
  return params.toString();
}

export function getCatalogTagFilterHref(tag: string): string {
  const query = serializeCatalogUrlState({
    search: '',
    selectedShelfId: '',
    legacyCategory: '',
    selectedTags: [tag],
    page: 0,
  });
  return `/?${query}`;
}

export function resolveLegacyCatalogShelf(
  state: CatalogUrlState,
  shelves: CatalogShelfOption[],
): CatalogUrlState {
  if (state.selectedShelfId || !state.legacyCategory) return state;
  const legacyName = state.legacyCategory.trim().toLocaleLowerCase('en');
  const shelf = shelves.find((candidate) => (
    [candidate.name, ...candidate.legacyNames]
      .some((name) => name.trim().toLocaleLowerCase('en') === legacyName)
  ));
  return shelf
    ? { ...state, selectedShelfId: shelf.id, legacyCategory: '' }
    : state;
}

export function getCatalogPageState(state: CatalogUrlState, page: number): CatalogUrlState {
  return { ...state, page: Math.max(0, page) };
}

export function getCatalogItemsQueryParams(state: CatalogUrlState, pageSize: number) {
  return {
    ...(state.selectedShelfId
      ? { shelfId: state.selectedShelfId }
      : state.selectedGroupId
        ? { groupId: state.selectedGroupId }
        : state.legacyCategory ? { category: state.legacyCategory } : {}),
    ...(state.search.trim() ? { search: state.search.trim() } : {}),
    ...(state.selectedTags.length ? { tags: state.selectedTags } : {}),
    limit: pageSize + 1,
    offset: state.page * pageSize,
  };
}
