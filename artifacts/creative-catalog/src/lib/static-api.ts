import type { CatalogCategory, CatalogItem } from '@workspace/api-client-react';

/**
 * Read-only stand-in for the catalog API, used by the static GitHub Pages build.
 * It answers the same GET routes from a bundled catalog.json snapshot and mirrors
 * the server's filtering, ordering and paging so the pages behave the same.
 */

type Snapshot = {
  exportedAt: string;
  source: string;
  items: CatalogItem[];
  /** Shelves as GET /catalog/categories returns them. */
  categories?: CatalogCategory[];
  /** Category names grouped under each shelf id. */
  shelfCategoryNames?: Record<string, string[]>;
};

const normalizeLabel = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');

const READ_ONLY_MESSAGE = 'This is a read-only copy of the catalog. Changes can only be made in the full app.';

export function filterCatalogItems(
  items: CatalogItem[],
  params: { categories?: string[]; tags?: string[]; anyTags?: string[]; search?: string; limit?: number; offset?: number },
): CatalogItem[] {
  const categories = params.categories?.map(normalizeLabel);
  const search = params.search?.trim().toLowerCase();
  const tags = params.tags ?? [];
  const anyTags = params.anyTags ?? [];
  const matches = items.filter((item) => {
    if (categories && ![item.category, ...(item.extraCategories ?? [])].some((name) => categories.includes(normalizeLabel(name)))) return false;
    if (tags.length && !tags.every((tag) => item.tags.includes(tag))) return false;
    if (anyTags.length && !anyTags.some((tag) => item.tags.includes(tag))) return false;
    if (!search) return true;
    const haystack = [
      item.title,
      item.category,
      ...(item.extraCategories ?? []),
      item.description ?? '',
      item.contributor ?? '',
      item.tags.join(' '),
      item.sourceType ?? '',
      item.collectionType ?? '',
      ...(item.topics ?? []),
      ...(item.mediums ?? []),
      ...(item.formats ?? []),
      ...(item.periods ?? []),
      ...(item.places ?? []),
      ...(item.creators ?? []),
    ].join(' ').toLowerCase();
    return haystack.includes(search);
  });

  matches.sort((a, b) => {
    const byDate = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (byDate) return byDate;
    if (a.title !== b.title) return a.title < b.title ? -1 : 1;
    return a.id - b.id;
  });

  const offset = params.offset ?? 0;
  return matches.slice(offset, offset + (params.limit ?? 500));
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function route(snapshot: Snapshot, method: string, url: URL): Response {
  const { items } = snapshot;
  const path = url.pathname.replace(/^.*?\/api\//, '/');

  if (method !== 'GET') return json({ error: READ_ONLY_MESSAGE }, 405);

  if (path === '/catalog/items') {
    const q = url.searchParams;
    const toNumber = (value: string | null) => (value == null ? undefined : Number(value));
    const shelfId = q.get('shelfId');
    const legacyCategory = q.get('category');
    let categories: string[] | undefined;
    if (shelfId) {
      categories = snapshot.shelfCategoryNames?.[shelfId];
      if (!categories) return json({ error: 'The selected shelf is not available.' }, 400);
    } else if (q.get('groupId')) {
      const shelves = snapshot.categories?.filter((category) => category.groupId === q.get('groupId')) ?? [];
      if (!shelves.length) return json({ error: 'The selected group is not available.' }, 400);
      categories = shelves.flatMap((shelf) => snapshot.shelfCategoryNames?.[shelf.id] ?? [shelf.name, ...shelf.legacyNames]);
    } else if (legacyCategory) {
      const shelf = snapshot.categories?.find((candidate) => [candidate.name, ...candidate.legacyNames].some((name) => normalizeLabel(name) === normalizeLabel(legacyCategory)));
      categories = shelf ? snapshot.shelfCategoryNames?.[shelf.id] ?? [shelf.name, ...shelf.legacyNames] : [legacyCategory];
    }
    return json(filterCatalogItems(items, {
      categories,
      tags: q.getAll('tags'),
      anyTags: q.getAll('anyTags'),
      search: q.get('search') ?? undefined,
      limit: toNumber(q.get('limit')),
      offset: toNumber(q.get('offset')),
    }));
  }

  const itemMatch = path.match(/^\/catalog\/items\/(\d+)$/);
  if (itemMatch) {
    const item = items.find(({ id }) => id === Number(itemMatch[1]));
    return item ? json(item) : json({ error: 'Catalog item not found' }, 404);
  }

  if (path === '/catalog/categories') {
    if (snapshot.categories) return json(snapshot.categories);
    const counts = new Map<string, number>();
    for (const item of items) for (const name of new Set([item.category, ...(item.extraCategories ?? [])])) counts.set(name, (counts.get(name) ?? 0) + 1);
    return json([...counts].map(([name, count]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, count, legacyNames: [], groupId: 'other', groupName: 'Other' })).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));
  }

  if (path === '/catalog/tags') {
    const counts = new Map<string, number>();
    for (const item of items) for (const tag of new Set(item.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return json([...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => a.tag.localeCompare(b.tag)));
  }

  if (path === '/catalog/summary') {
    const recentItems = [...items]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id)
      .slice(0, 6);
    return json({ totalItems: items.length, categoryCount: new Set(items.map((item) => item.category)).size, recentItems });
  }

  if (path === '/healthz') return json({ status: 'ok' });

  return json({ error: 'Not found' }, 404);
}

/** Routes every same-origin /api/ request to the bundled snapshot. */
export function installStaticApi(): void {
  const realFetch = window.fetch.bind(window);
  let snapshot: Promise<Snapshot> | null = null;
  const loadSnapshot = () => {
    snapshot ??= realFetch(`${import.meta.env.BASE_URL}catalog.json`).then((res) => {
      if (!res.ok) throw new Error(`catalog.json could not be loaded (${res.status})`);
      return res.json() as Promise<Snapshot>;
    }).catch((error) => {
      snapshot = null;
      throw error;
    });
    return snapshot;
  };

  window.fetch = async (input, init) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : String(input), window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
      return realFetch(input, init);
    }
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    return route(await loadSnapshot(), method, url);
  };
}
