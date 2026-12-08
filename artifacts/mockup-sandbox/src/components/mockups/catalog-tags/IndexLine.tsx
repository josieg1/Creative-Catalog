import './_group.css';
import type { CSSProperties } from 'react';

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

function Cover() {
  const [bg, ink] = coverTones[item.id % coverTones.length];
  return (
    <div className="cover-placeholder" style={{ '--cover-bg': bg, '--cover-ink': ink } as CSSProperties}>
      <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span>
      <span className="cover-glyph">{item.title.charAt(0).toUpperCase()}</span>
      <span className="cover-category">{item.category}</span>
    </div>
  );
}

export function IndexLine() {
  const fullIndex = item.tags.join('; ');

  return (
    <div className="catalog-preview">
      <article className="item-card">
        <a className="cover-link" href="#entry" aria-label={`Open ${item.title}`}>
          <div className="item-cover"><Cover /></div>
        </a>
        <div className="item-meta">
          <h2 className="item-title"><a href="#entry">{item.title}</a></h2>
          <p className="item-description">{item.description}</p>
          <p
            className="tag-list"
            aria-label={`Catalog index. ${fullIndex}. Full tag details are on the entry page.`}
            title="Full tag details are on the entry page"
            style={{
              display: 'block',
              overflow: 'hidden',
              margin: '10px 0 12px',
              color: '#53635b',
              fontFamily: 'var(--app-font-mono)',
              fontSize: '9px',
              lineHeight: 1.5,
              letterSpacing: '.015em',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: '#9b604d', textTransform: 'uppercase', letterSpacing: '.08em' }}>Topic / </span>
            graphic design · visual culture · typography
            <span style={{ color: '#9b604d' }}> &nbsp;— &nbsp;Medium / </span>
            printed matter
            <span style={{ color: '#7c827a' }}> &nbsp;· &nbsp;+7 facets</span>
          </p>
          <div className="item-byline">
            <span>Found by {item.contributor}</span>
            <span>{item.category}</span>
          </div>
          <a className="link-out" href={item.sourceUrl} target="_blank" rel="noreferrer">Visit archive ↗</a>
        </div>
      </article>
    </div>
  );
}
