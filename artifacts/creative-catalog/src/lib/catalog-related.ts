import type { CatalogItem } from '@workspace/api-client-react';

type RelatedEntry = Pick<CatalogItem, 'id' | 'tags' | 'createdAt' | 'title'>;

export function chunkRelatedTags(tags: string[], chunkSize = 12): string[][] {
  if (chunkSize < 1) return [];
  const chunks: string[][] = [];
  for (let index = 0; index < tags.length; index += chunkSize) {
    chunks.push(tags.slice(index, index + chunkSize));
  }
  return chunks;
}

/**
 * Rank candidates by the number of shared tags, then by recency and title.
 * Results from per-tag API queries can overlap, so IDs are deduplicated here.
 */
export function selectRelatedCatalogItems<T extends RelatedEntry>(
  current: Pick<CatalogItem, 'id' | 'tags'>,
  candidates: T[],
  limit = 6,
): T[] {
  if (!current.tags.length || limit <= 0) return [];

  const currentTags = new Set(current.tags);
  const matches = new Map<number, { item: T; sharedTagCount: number }>();

  for (const item of candidates) {
    if (item.id === current.id) continue;
    const sharedTagCount = new Set(item.tags.filter((tag) => currentTags.has(tag))).size;
    if (!sharedTagCount) continue;

    const existing = matches.get(item.id);
    if (!existing || sharedTagCount > existing.sharedTagCount) {
      matches.set(item.id, { item, sharedTagCount });
    }
  }

  return [...matches.values()]
    .sort((a, b) => {
      if (a.sharedTagCount !== b.sharedTagCount) return b.sharedTagCount - a.sharedTagCount;
      const dateDifference = new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
      if (dateDifference) return dateDifference;
      if (a.item.title !== b.item.title) return a.item.title.localeCompare(b.item.title);
      return a.item.id - b.item.id;
    })
    .slice(0, limit)
    .map(({ item }) => item);
}
