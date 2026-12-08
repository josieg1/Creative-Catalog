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

export function TwoChipMore() {
  const [expanded, setExpanded] = useState(false);
  const featuredTags = [
    item.tags.find((tag) => tag.startsWith('topic:')),
    item.tags.find((tag) => tag.startsWith('medium:')),
  ].filter((tag): tag is string => Boolean(tag));
  const remainingTags = item.tags.filter((tag) => !featuredTags.includes(tag));

  return (
    <div className="catalog-preview">
      <article className="item-card">
        <a className="cover-link" href="#entry">
          <div className="item-cover"><Cover /></div>
        </a>
        <div className="item-meta">
          <h2 className="item-title"><a href="#entry">{item.title}</a></h2>
          <p className="item-description">{item.description}</p>
          <div className="tag-list two-chip-tag-list" aria-label="Entry tags">
            {featuredTags.map((tag) => {
              const { group } = splitTag(tag);
              return <span className={`tag-pill tag-${group}`} key={tag}>{prettyTag(tag)}</span>;
            })}
            <button
              className="tag-count two-chip-count"
              type="button"
              aria-expanded={expanded}
              aria-controls="two-chip-secondary-tags"
              aria-label={expanded ? 'Hide 9 additional tags' : 'Show 9 additional tags'}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? '−9' : `+${remainingTags.length}`}
            </button>
            {expanded && (
              <div className="two-chip-secondary" id="two-chip-secondary-tags">
                {remainingTags.map((tag) => {
                  const { group } = splitTag(tag);
                  return <span className={`tag-pill tag-${group}`} key={tag}>{prettyTag(tag)}</span>;
                })}
              </div>
            )}
          </div>
          <div className="item-byline">
            <span>Found by {item.contributor}</span>
            <span>{item.category}</span>
          </div>
          <a className="link-out" href={item.sourceUrl} target="_blank" rel="noreferrer">Visit archive ↗</a>
        </div>
      </article>
      <style>{`
        .two-chip-tag-list {
          align-items: center;
          min-height: 22px;
        }
        .two-chip-tag-list .tag-pill {
          padding: 4px 7px;
          color: #344f45;
          background: #e8e4d9;
        }
        .two-chip-tag-list .tag-topic {
          border-color: #cbb8a5;
          background: #eee5d9;
        }
        .two-chip-tag-list .tag-medium {
          border-color: #b9c8c2;
          background: #e2e9e4;
        }
        .two-chip-count {
          min-height: 24px;
          padding: 0 5px !important;
          color: #788078 !important;
          font-size: 9px !important;
          letter-spacing: .035em;
          transition: color 150ms ease, transform 150ms ease;
        }
        .two-chip-count:hover {
          color: #344f45 !important;
          transform: translateY(-1px);
        }
        .two-chip-count:focus-visible {
          outline: 2px solid #c45c3f;
          outline-offset: 3px;
        }
        .two-chip-secondary {
          display: contents;
        }
        @media (prefers-reduced-motion: reduce) {
          .two-chip-count { transition: none; }
        }
      `}</style>
    </div>
  );
}
