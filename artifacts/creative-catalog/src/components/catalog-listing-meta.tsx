import type { CatalogCategory, CatalogItem } from '@workspace/api-client-react';
import { CategoryIcon } from '@workspace/creative-catalog-design-system/components/ui/category-icon';
import { sourceHost } from '@/components/catalog-media';

/** Context under a listing: its category pill, then era and source site. */
export function CatalogListingMeta({ item, categories }: { item: CatalogItem; categories: CatalogCategory[] }) {
  const era = item.periods?.[0]
    ?? (item.dateStart != null && item.dateEnd != null && item.dateStart !== item.dateEnd
      ? `${item.dateStart}–${item.dateEnd}`
      : item.dateStart ?? item.dateEnd ?? null);
  const rest = [era, sourceHost(item.sourceUrl)].filter(Boolean).join(' · ');
  const shelf = categories.find((category) => category.name === item.category || category.legacyNames.includes(item.category));

  return <>
    <span className="meta-pill">
      <CategoryIcon shelf={item.category} groupId={shelf?.groupId} iconId={shelf?.iconId} className="pixel-icon--sm" />
      <span className="meta-pill-label">{item.category}</span>
    </span>
    <span className="meta-rest">{rest}</span>
  </>;
}
