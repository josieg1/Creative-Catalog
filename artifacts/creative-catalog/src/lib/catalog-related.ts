import type { CatalogItem } from '@workspace/api-client-react';

type RelatedEntry = Pick<
  CatalogItem,
  | 'id'
  | 'tags'
  | 'createdAt'
  | 'title'
  | 'sourceUrl'
  | 'category'
  | 'extraCategories'
  | 'topics'
  | 'mediums'
  | 'formats'
  | 'periods'
  | 'dateStart'
  | 'dateEnd'
  | 'places'
  | 'creators'
  | 'sourceType'
  | 'collectionType'
  | 'description'
>;

type ScoredRelatedEntry<T> = { item: T; score: number; sharedTags: number };

const tagWeights: Record<string, number> = {
  topic: 4.5,
  creator: 6,
  place: 5,
  medium: 3.25,
  format: 2.5,
  era: 1.75,
  'source-type': 0.75,
  'collection-type': 1,
  source: 0.2,
};

const ignoredWords = new Set([
  'about', 'after', 'also', 'from', 'into', 'over', 'that', 'their', 'there', 'these',
  'this', 'through', 'with', 'your', 'which', 'will', 'have', 'what', 'when', 'where',
  'were', 'while', 'using', 'more', 'some', 'such', 'than', 'then', 'them', 'they',
  'page', 'site', 'online', 'digital', 'collection', 'archive', 'resource', 'design',
]);

function normalizeValue(value: string): string {
  return value.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ');
}

function valueSet(values: string[] | null | undefined): Set<string> {
  return new Set((values ?? []).filter((value): value is string => typeof value === 'string').map(normalizeValue).filter(Boolean));
}

function overlapCount(left: string[] | null | undefined, right: string[] | null | undefined): number {
  const rightSet = valueSet(right);
  return [...valueSet(left)].filter((value) => rightSet.has(value)).length;
}

function sharedTagScore(left: string[], right: string[]): { score: number; count: number } {
  const rightSet = new Set(right ?? []);
  let score = 0;
  let count = 0;
  for (const tag of new Set(left ?? [])) {
    if (!rightSet.has(tag)) continue;
    const separator = tag.indexOf(':');
    const group = separator < 0 ? '' : tag.slice(0, separator);
    score += tagWeights[group] ?? 1.25;
    count += 1;
  }
  return { score, count };
}

function titleTerms(value: string | null | undefined): Set<string> {
  return new Set(
    (value ?? '')
      .toLocaleLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length >= 4 && !ignoredWords.has(word)),
  );
}

function textOverlapScore(left: string | null | undefined, right: string | null | undefined, weight: number): number {
  const leftTerms = titleTerms(left);
  if (!leftTerms.size) return 0;
  const rightTerms = titleTerms(right);
  let shared = 0;
  for (const term of leftTerms) if (rightTerms.has(term)) shared += 1;
  return Math.min(shared, 4) * weight;
}

function dateOverlapScore(current: RelatedEntry, candidate: RelatedEntry): number {
  const currentStart = current.dateStart ?? current.dateEnd;
  const currentEnd = current.dateEnd ?? current.dateStart;
  const candidateStart = candidate.dateStart ?? candidate.dateEnd;
  const candidateEnd = candidate.dateEnd ?? candidate.dateStart;
  if (currentStart == null || currentEnd == null || candidateStart == null || candidateEnd == null) return 0;
  if (currentStart <= candidateEnd && candidateStart <= currentEnd) return 1.25;
  const distance = Math.min(Math.abs(currentStart - candidateEnd), Math.abs(candidateStart - currentEnd));
  return distance <= 5 ? 0.5 : 0;
}

function scoreCandidate(current: RelatedEntry, candidate: RelatedEntry): ScoredRelatedEntry<RelatedEntry> {
  const tags = sharedTagScore(current.tags ?? [], candidate.tags ?? []);
  const currentShelves = [current.category, ...(current.extraCategories ?? [])];
  const candidateShelves = [candidate.category, ...(candidate.extraCategories ?? [])];
  const sharedShelves = overlapCount(currentShelves, candidateShelves);
  const sharedTopics = overlapCount(current.topics, candidate.topics);
  const sharedMediums = overlapCount(current.mediums, candidate.mediums);
  const sharedFormats = overlapCount(current.formats, candidate.formats);
  const sharedPeriods = overlapCount(current.periods, candidate.periods);
  const sharedPlaces = overlapCount(current.places, candidate.places);
  const sharedCreators = overlapCount(current.creators, candidate.creators);
  let score = tags.score
    + sharedShelves * 1.8
    + sharedTopics * 1.3
    + sharedMediums * 1.1
    + sharedFormats * 0.8
    + sharedPeriods * 0.8
    + sharedPlaces * 2.5
    + sharedCreators * 3.5
    + dateOverlapScore(current, candidate);

  if (current.sourceType && candidate.sourceType && normalizeValue(current.sourceType) === normalizeValue(candidate.sourceType)) {
    score += 0.65;
  }
  if (current.collectionType && candidate.collectionType && normalizeValue(current.collectionType) === normalizeValue(candidate.collectionType)) {
    score += 0.85;
  }

  score += textOverlapScore(current.title, candidate.title, 0.55);
  score += textOverlapScore(current.description, candidate.description, 0.12);

  return { item: candidate, score, sharedTags: tags.count };
}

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
  current: RelatedEntry | null,
  candidates: T[],
  limit = 6,
): T[] {
  if (!current || limit <= 0) return [];
  const matches = new Map<number, ScoredRelatedEntry<T>>();

  for (const item of candidates) {
    if (item.id === current.id) continue;
    const match = scoreCandidate(current, item);
    if (match.score < 1.5) continue;
    const existing = matches.get(item.id);
    if (!existing || match.score > existing.score) {
      matches.set(item.id, { ...match, item });
    }
  }

  return [...matches.values()]
    .sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score;
      if (a.sharedTags !== b.sharedTags) return b.sharedTags - a.sharedTags;
      const dateDifference = new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
      if (dateDifference) return dateDifference;
      if (a.item.title !== b.item.title) return a.item.title.localeCompare(b.item.title);
      return a.item.id - b.item.id;
    })
    .slice(0, limit)
    .map(({ item }) => item);
}
