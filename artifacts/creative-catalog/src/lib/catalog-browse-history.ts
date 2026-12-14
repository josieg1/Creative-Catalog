export type CatalogBrowseSnapshot = {
  search: string;
  selectedShelfId: string;
  legacyCategory: string;
  selectedGroupId?: string;
  selectedTags: string[];
  page: number;
  scrollY: number;
};

type CatalogReturnMarker = {
  itemId: number;
  savedAt: number;
};

const BROWSE_STATE_KEY = 'margin-notes:catalog-browse-state';
const RETURN_MARKER_KEY = 'margin-notes:catalog-return-marker';
const RETURN_MARKER_MAX_AGE_MS = 12 * 60 * 60 * 1000;

let memoryBrowseSnapshot: CatalogBrowseSnapshot | null = null;
let memoryReturnMarker: CatalogReturnMarker | null = null;

function readStoredJson(key: string): unknown {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.sessionStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function writeStoredJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Keep same-tab navigation working when browser storage is unavailable.
  }
}

function normalizeSnapshot(value: unknown): CatalogBrowseSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const snapshot = value as Partial<CatalogBrowseSnapshot> & { selectedCategory?: unknown };
  if (
    typeof snapshot.search !== 'string' ||
    !Array.isArray(snapshot.selectedTags)
  ) return null;

  return {
    search: snapshot.search,
    selectedShelfId: typeof snapshot.selectedShelfId === 'string' ? snapshot.selectedShelfId : '',
    // Older session snapshots stored the shelf's display name in selectedCategory.
    legacyCategory: typeof snapshot.legacyCategory === 'string'
      ? snapshot.legacyCategory
      : typeof snapshot.selectedCategory === 'string' ? snapshot.selectedCategory : '',
    ...(typeof snapshot.selectedGroupId === 'string' && snapshot.selectedGroupId ? { selectedGroupId: snapshot.selectedGroupId } : {}),
    selectedTags: snapshot.selectedTags.filter((tag): tag is string => typeof tag === 'string'),
    page: Number.isInteger(snapshot.page) ? Math.max(0, Number(snapshot.page)) : 0,
    scrollY: Number.isFinite(snapshot.scrollY) ? Math.max(0, Number(snapshot.scrollY)) : 0,
  };
}

function readReturnMarker(): CatalogReturnMarker | null {
  const value = readStoredJson(RETURN_MARKER_KEY) ?? memoryReturnMarker;
  if (!value || typeof value !== 'object') return null;
  const marker = value as Partial<CatalogReturnMarker>;
  if (!Number.isFinite(marker.itemId) || !Number.isFinite(marker.savedAt)) return null;
  if (Date.now() - Number(marker.savedAt) > RETURN_MARKER_MAX_AGE_MS) return null;
  return { itemId: Number(marker.itemId), savedAt: Number(marker.savedAt) };
}

export function getCatalogBrowseStateForReturn(): CatalogBrowseSnapshot | null {
  if (!readReturnMarker()) return null;
  return normalizeSnapshot(readStoredJson(BROWSE_STATE_KEY)) ?? memoryBrowseSnapshot;
}

export function saveCatalogBrowseState(snapshot: CatalogBrowseSnapshot) {
  const normalized = normalizeSnapshot(snapshot);
  if (!normalized) return;
  memoryBrowseSnapshot = normalized;
  writeStoredJson(BROWSE_STATE_KEY, normalized);
}

export function rememberCatalogItemOrigin(itemId: number, snapshot: CatalogBrowseSnapshot) {
  saveCatalogBrowseState(snapshot);
  const marker = { itemId, savedAt: Date.now() };
  memoryReturnMarker = marker;
  writeStoredJson(RETURN_MARKER_KEY, marker);
}

export function wasOpenedFromCatalog(itemId: number) {
  const marker = readReturnMarker();
  return !!marker && marker.itemId === itemId;
}
