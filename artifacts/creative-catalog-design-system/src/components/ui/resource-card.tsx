import { useState } from 'react';
import { PixelIcon } from './pixel-icon';
import { CategoryIcon } from './category-icon';
import { TagList } from './catalog-tags';

export type ResourceCardItem = {
  title: string;
  category: string;
  groupId?: string;
  description?: string;
  contributor?: string;
  era?: string;
  sourceUrl: string;
  imageUrl?: string;
  tags: string[];
  index?: string;
};

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function ResourceCard({
  item,
  variant = 'card',
}: {
  item: ResourceCardItem;
  variant?: 'tile' | 'card' | 'list';
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const metaRest = [item.era, hostOf(item.sourceUrl)].filter(Boolean).join(' · ');

  const cover = item.imageUrl && !imageFailed ? (
    <img
      src={item.imageUrl}
      alt={`Cover image for ${item.title}`}
      loading="lazy"
      onError={() => setImageFailed(true)}
    />
  ) : (
    <div className="cc-cover-fallback" role="img" aria-label={`${item.title}, ${item.category}`}>
      <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--lg" />
      <span className="cc-cover-title">{item.title}</span>
    </div>
  );

  if (variant === 'tile') {
    return (
      <article className="cc-resource-card cc-resource-card--tile">
        <div className="cc-resource-cover cc-resource-cover--square">{cover}</div>
        <div className="cc-resource-meta">
          <h3>{item.title}</h3>
          <p className="cc-resource-sub">
            <span className="cc-shelf-pill">
              <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--sm" />
              {item.category}
            </span>
            {metaRest && <span className="cc-resource-rest">{metaRest}</span>}
          </p>
        </div>
      </article>
    );
  }

  if (variant === 'list') {
    return (
      <article className="cc-resource-row">
        <div className="cc-resource-row-thumb">{cover}</div>
        <div className="cc-resource-row-body">
          <h3>{item.title}</h3>
          <p className="cc-resource-sub">
            <span className="cc-shelf-pill">
              <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--sm" />
              {item.category}
            </span>
            {metaRest && <span className="cc-resource-rest">{metaRest}</span>}
          </p>
        </div>
        <div className="cc-resource-row-end">
          <TagList tags={item.tags} compact />
          <a
            className="cc-button cc-button--outline cc-button--icon"
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`Visit ${item.title}`}
          >
            <PixelIcon name="arrowUpRight" />
          </a>
        </div>
      </article>
    );
  }

  return (
    <article className="cc-resource-card">
      <div className="cc-resource-cover">{cover}</div>
      <div className="cc-resource-meta">
        <h3>{item.title}</h3>
        <p className="cc-resource-sub">
          <span className="cc-shelf-pill">
            <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--sm" />
            {item.category}
          </span>
          {metaRest && <span className="cc-resource-rest">{metaRest}</span>}
        </p>
        {item.description && <p className="cc-resource-description">{item.description}</p>}
        <TagList tags={item.tags} compact />
        <a className="cc-resource-link" href={item.sourceUrl} target="_blank" rel="noreferrer">
          Visit archive <PixelIcon name="arrowUpRight" />
        </a>
      </div>
    </article>
  );
}
