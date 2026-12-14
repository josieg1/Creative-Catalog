import { useState } from 'react';
import { PixelIcon } from './pixel-icon';
import { TagList } from './catalog-tags';

export type ResourceCardItem = {
  title: string;
  category: string;
  description: string;
  contributor: string;
  sourceUrl: string;
  imageUrl?: string;
  tags: string[];
  index?: string;
};

export function ResourceCard({ item }: { item: ResourceCardItem }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article className="cc-resource-card">
      <div className="cc-resource-cover">
        {item.imageUrl && !imageFailed ? (
          <img
            src={item.imageUrl}
            alt={`Cover image for ${item.title}`}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="cc-cover-fallback" role="img" aria-label={`${item.title}, ${item.category}`}>
            <span className="cc-cover-index">MN / {item.index ?? '001'}</span>
            <span className="cc-cover-title">{item.title}</span>
          </div>
        )}
        <span className="cc-cover-category">{item.category}</span>
      </div>
      <div className="cc-resource-meta">
        <h3>{item.title}</h3>
        <p className="cc-resource-description">{item.description}</p>
        <TagList tags={item.tags} compact />
        <div className="cc-resource-byline">
          <span>Found by {item.contributor}</span>
          <span>{item.category}</span>
        </div>
        <a className="cc-resource-link" href={item.sourceUrl} target="_blank" rel="noreferrer">
          Visit archive <PixelIcon name="arrowUpRight" />
        </a>
      </div>
    </article>
  );
}
