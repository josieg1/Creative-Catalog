export type CatalogUrlState = {
  search: string;
  selectedCategory: string;
  selectedTags: string[];
  page: number;
};

export function getCatalogPageState(state: CatalogUrlState, page: number): CatalogUrlState {
  return { ...state, page: Math.max(0, page) };
}

export function getCatalogItemsQueryParams(state: CatalogUrlState, pageSize: number) {
  return {
    ...(state.selectedCategory ? { category: state.selectedCategory } : {}),
    ...(state.search.trim() ? { search: state.search.trim() } : {}),
    ...(state.selectedTags.length ? { tags: state.selectedTags } : {}),
    limit: pageSize + 1,
    offset: state.page * pageSize,
  };
}
