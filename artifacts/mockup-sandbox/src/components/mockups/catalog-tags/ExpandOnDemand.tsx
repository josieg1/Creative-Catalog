import './_group.css';
import { useState, type CSSProperties } from 'react';

const item = {
  id: 321,
  title: 'Printed matter, collected in public',
  description:
    'A digitized collection of everyday graphic culture, from printed ephemera and visual research to the archives that keep it in circulation.',
  category: 'Ephemera',
  contributor: 'Josie Glassman',
  sourceUrl: 'https://archive.org',
  tags: [
    'topic: graphic design',
    'topic: visual culture',
    'topic: typography',
    'medium: printed matter',
    'medium: ephemera',
    'format: digital archive',
    'era: 1970s',
    'place: United States',
    'creator: Margaret Calvert',
    'source-type: public archive',
    'collection-type: reference collection',
  ],
};

const coverTones = [
  ['#d9c6a9', '#3d5144'],
  ['#c9d4c8', '#344a43'],
  ['#e1b8a5', '#713e36'],
];

function splitTag(tag: string) {
  const [group, ...parts] = tag.split(':');
  return { group, value: parts.join(':') };
}

function prettyTag(tag: string) {
  const { group, value } = splitTag(tag);
  return `${group}: ${value.replaceAll('-', ' ')}`;
}

function Cover() {
  const [bg, ink] = coverTones[item.id % coverTones.length];
  return (
    <div
      className="cover-placeholder"
      style={{ '--cover-bg': bg, '--cover-ink': ink } as CSSProperties}
    >
      <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span>
      <span className="cover-glyph">{item.title.charAt(0).toUpperCase()}</span>
      <span className="cover-category">{item.category}</span>
    </div>
  );
}

export function ExpandOnDemand() {
  const [expanded, setExpanded] = useState(false);
  const visibleTags = expanded ? item.tags : item.tags.slice(0, 3);

  return (
    <div className="catalog-preview expand-preview">
      <style>{`
        .expand-preview {
          min-height: 100%;
          padding: 12px;
          background: var(--catalog-paper);
        }
        .expand-preview .item-card {
          width: 100%;
        }
        .expand-preview .item-cover { height: 230px; }
        .expand-tags {
          margin: 10px 0 12px;
        }
        .expand-tags__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 5px;
        }
        .expand-tags__eyebrow,
        .expand-tags__state {
          color: #89877b;
          font: 8px var(--app-font-mono);
          letter-spacing: .09em;
          text-transform: uppercase;
        }
        .expand-tags__state {
          color: #a26349;
        }
        .expand-preview .tag-count {
          display: flex;
          width: 100%;
          align-items: center;
          justify-content: flex-start;
          gap: 8px;
          padding: 4px 0;
          color: #39564a;
          font: 9px var(--app-font-mono);
          text-align: left;
        }
        .tag-count__number {
          display: inline-grid;
          width: 18px;
          height: 18px;
          place-items: center;
          border: 1px solid #c9c3b5;
          border-radius: 50%;
          color: #735e4d;
          font-size: 8px;
        }
        .tag-count__chevron {
          margin-left: auto;
          font-size: 12px;
          transition: transform 180ms ease;
        }
        .tag-count__chevron.is-open { transform: rotate(180deg); }
        .expand-preview .tag-count:hover { color: #a55439; }
        .expand-preview .tag-count:focus-visible {
          border-radius: 2px;
          outline: 2px solid #a55439;
          outline-offset: 3px;
        }
      `}</style>
      <article className="item-card">
        <a className="cover-link" href="#entry">
          <div className="item-cover"><Cover /></div>
        </a>
        <div className="item-meta">
          <h2 className="item-title"><a href="#entry">{item.title}</a></h2>
          <p className="item-description">{item.description}</p>
          <div className="expand-tags">
            <div className="expand-tags__header">
              <span className="expand-tags__eyebrow">Filed under</span>
              <span className="expand-tags__state" aria-live="polite">
                {expanded ? 'All descriptors' : 'Quick index'}
              </span>
            </div>
            <div className="tag-list" id="expand-on-demand-tags">
              {visibleTags.map((tag) => {
                const { group } = splitTag(tag);
                return (
                  <span className={`tag-pill tag-${group}`} key={tag}>
                    {prettyTag(tag)}
                  </span>
                );
              })}
              {!expanded && <span className="tag-more">+{item.tags.length - 3} more</span>}
            </div>
            <button
              className="tag-count"
              type="button"
              aria-expanded={expanded}
              aria-controls="expand-on-demand-tags"
              onClick={() => setExpanded((value) => !value)}
            >
              <span>{expanded ? 'Show fewer tags' : 'Show all tags'}</span>
              <span className="tag-count__number" aria-label={`${item.tags.length} tags`}>
                {item.tags.length}
              </span>
              <span
                className={`tag-count__chevron${expanded ? ' is-open' : ''}`}
                aria-hidden="true"
              >
                ↓
              </span>
            </button>
          </div>
          <div className="item-byline">
            <span>Found by {item.contributor}</span>
            <span>{item.category}</span>
          </div>
          <a className="link-out" href={item.sourceUrl} target="_blank" rel="noreferrer">
            Visit archive ↗
          </a>
        </div>
      </article>
    </div>
  );
}
