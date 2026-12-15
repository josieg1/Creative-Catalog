import { useState } from 'react';
import { PixelIcon } from './pixel-icon';
import { CategoryIcon } from './category-icon';
import { Button } from './button';
import { MenuButton, type MenuItem } from './menu';
import { GroupBox } from './sheet';
import { TagList } from './catalog-tags';
import { pxInterfaceEssentialBin, pxInterfaceEssentialEditFill, pxInterfaceEssentialShare1 } from './pixel-icons';

export type ResourceDetailItem = {
  title: string;
  category: string;
  groupId?: string;
  groupName?: string;
  extraCategories?: string[];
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
  onCopyLink?: () => void;
};

export function ResourceDetails({ item, onBack, onEdit, onRemove, onCopyLink }: Props) {
  const [imageFailed, setImageFailed] = useState(false);

  const menuItems: MenuItem[] = [
    ...(onCopyLink ? [{ label: 'Copy archive link', icon: pxInterfaceEssentialShare1, onSelect: onCopyLink }] : []),
    ...(onEdit ? [{ label: 'Edit entry', icon: pxInterfaceEssentialEditFill, shortcut: 'E', onSelect: onEdit }] : []),
    ...(onRemove ? [{ kind: 'separator' as const }, { label: 'Remove entry…', icon: pxInterfaceEssentialBin, onSelect: onRemove }] : []),
  ];

  return (
    <article className="cc-resource-detail">
      <Button type="button" variant="outline" size="sm" className="cc-back-link cc-target" onClick={onBack}>
        <PixelIcon name="arrowLeft" /> Back to catalog
      </Button>
      <div className="cc-detail-grid">
        <div className="cc-detail-art">
          {item.imageUrl && !imageFailed ? (
            <img src={item.imageUrl} alt={`Thumbnail for ${item.title}`} onError={() => setImageFailed(true)} />
          ) : (
            <div className="cc-cover-fallback cc-detail-fallback" role="img" aria-label={`${item.title}, ${item.category}`}>
              <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--xl" />
              <span className="cc-cover-title">{item.title}</span>
            </div>
          )}
        </div>

        <div className="cc-detail-content cc-stack" data-space="group">
          <div className="cc-stack" data-space="related">
            <div className="cc-cluster" data-space="related">
              <span className="cc-shelf-pill">
                <CategoryIcon shelf={item.category} groupId={item.groupId} className="pixel-icon--sm" />
                {item.category}
              </span>
              {item.groupName && <span className="cc-eyebrow">{item.groupName}</span>}
            </div>
            <h2>{item.title}</h2>
            {item.description && <p className="cc-detail-description cc-measure">{item.description}</p>}
          </div>

          <div className="cc-detail-actions">
            <Button asChild framed>
              <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                Visit archive <PixelIcon name="arrowUpRight" />
              </a>
            </Button>
            {menuItems.length > 0 && (
              <MenuButton
                items={menuItems}
                trigger={(props) => (
                  <Button type="button" variant="secondary" {...props}>
                    Actions <PixelIcon name="chevronDown" />
                  </Button>
                )}
              />
            )}
          </div>

          {!!item.extraCategories?.length && (
            <GroupBox legend="Also on" dotted>
              <div className="cc-cluster" data-space="related">
                {item.extraCategories.map((shelf) => (
                  <span key={shelf} className="cc-shelf-pill">
                    <CategoryIcon shelf={shelf} className="pixel-icon--sm" />
                    {shelf}
                  </span>
                ))}
              </div>
            </GroupBox>
          )}

          <GroupBox legend="Tags">
            <TagList tags={item.tags} />
          </GroupBox>

          {!!item.facets?.length && (
            <GroupBox legend="Catalog details">
              <dl className="cc-detail-facts">
                {item.facets.map((facet) => (
                  <div key={facet.label}><dt>{facet.label}</dt><dd>{facet.value}</dd></div>
                ))}
              </dl>
            </GroupBox>
          )}

          <GroupBox legend="Record" dotted>
            <dl className="cc-detail-facts">
              <div><dt>Contributor</dt><dd>{item.contributor || 'Catalog archive'}</dd></div>
              {item.createdAt && <div><dt>Added</dt><dd>{item.createdAt}</dd></div>}
              <div><dt>Source link</dt><dd><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.sourceUrl} <PixelIcon name="arrowUpRight" /></a></dd></div>
            </dl>
          </GroupBox>
        </div>
      </div>
    </article>
  );
}
