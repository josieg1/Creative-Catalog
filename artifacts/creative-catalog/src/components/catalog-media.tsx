import { useState } from 'react';
import type { CatalogItem } from '@workspace/api-client-react';

export function sourceHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function isGifUrl(url: string) {
  try {
    const parsed = new URL(url);
    return /\.gif$/i.test(parsed.pathname) || ['gif'].includes((parsed.searchParams.get('format') ?? parsed.searchParams.get('fm') ?? '').toLowerCase());
  } catch {
    return false;
  }
}

/** Item image with a quiet monogram fallback when there is no image or it fails to load. */
export function ItemThumbnail({ item, size = 'large', alt }: { item: Pick<CatalogItem, 'title' | 'imageUrl'>; size?: 'large' | 'small'; alt?: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (item.title.trim().replace(/^[^\p{L}\p{N}]+/u, '').charAt(0) || '•').toUpperCase();
  if (item.imageUrl && !failed) {
    return <img src={item.imageUrl} alt={alt ?? ''} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
  }
  return <div className={`media-fallback${size === 'small' ? ' small' : ''}`} aria-hidden={alt ? undefined : true} role={alt ? 'img' : undefined} aria-label={alt}>{letter}</div>;
}
