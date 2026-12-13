import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { Button } from './button';
import { TagList } from './catalog-tags';

export type ResourceDetailItem = {
  title: string;
  category: string;
  description?: string;
  imageUrl?: string;
  tags: string[];
  contributor?: string;
  createdAt?: string;
  sourceUrl: string;
  facets?: Array<{ label: string; value: string }>;
  index?: string;
};

type Props = {
  item: ResourceDetailItem;
  onBack: () => void;
  onEdit?: () => void;
  onRemove?: () => void;
};

export function ResourceDetails({ item, onBack, onEdit, onRemove }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article className="cc-resource-detail">
      <button type="button" className="cc-back-link" onClick={onBack}>
        <ArrowLeft size={14} /> All shelves
      </button>
      <div className="cc-detail-grid">
        <div className="cc-detail-art">
          {item.imageUrl && !imageFailed ? (
            <img src={item.imageUrl} alt={`Thumbnail for ${item.title}`} onError={() => setImageFailed(true)} />
          ) : (
            <div className="cc-cover-fallback cc-detail-fallback" role="img" aria-label={`${item.title}, ${item.category}`}>
              <span className="cc-cover-index">MN / {item.index ?? '001'}</span>
              <span className="cc-cover-title">{item.title}</span>
            </div>
          )}
          <span className="cc-cover-category">{item.category}</span>
        </div>
        <div className="cc-detail-content">
          <p className="cc-eyebrow">{item.category} / Catalog entry {item.index ?? '001'}</p>
          <h2>{item.title}</h2>
          <p className="cc-detail-description">{item.description || 'A link worth keeping in circulation.'}</p>
          <div className="cc-detail-tags">
            <p className="cc-eyebrow">Filed under</p>
            <TagList tags={item.tags} />
          </div>
          {!!item.facets?.length && (
            <section className="cc-detail-facets" aria-label="Structured catalog details">
              <p className="cc-eyebrow">Catalog details</p>
              <dl>
                {item.facets.map((facet) => (
                  <div key={facet.label}><dt>{facet.label}</dt><dd>{facet.value}</dd></div>
                ))}
              </dl>
            </section>
          )}
          <div className="cc-detail-actions">
            <Button asChild><a href={item.sourceUrl} target="_blank" rel="noreferrer">Visit the archive <ExternalLink size={14} /></a></Button>
            {onEdit && <Button variant="secondary" onClick={onEdit}><Pencil size={14} /> Edit entry</Button>}
            {onRemove && <Button variant="destructive" onClick={onRemove}><Trash2 size={14} /> Remove</Button>}
          </div>
          <dl className="cc-detail-facts">
            <div><dt>Contributor</dt><dd>{item.contributor || 'A friend of the library'}</dd></div>
            {item.createdAt && <div><dt>Added to shelves</dt><dd>{item.createdAt}</dd></div>}
            <div><dt>Original link</dt><dd><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.sourceUrl} <ArrowUpRight size={13} /></a></dd></div>
          </dl>
        </div>
      </div>
    </article>
  );
}
