import './_group.css';
import type { CSSProperties } from 'react';

const item = {
  id: 321,
  title: 'Printed matter, collected in public',
  description: 'A digitized collection of everyday graphic culture, from printed ephemera and visual research to the archives that keep it in circulation.',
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
    <div className="cover-placeholder" style={{ '--cover-bg': bg, '--cover-ink': ink } as CSSProperties}>
      <span className="cover-index">MN / {String(item.id).padStart(3, '0')}</span>
      <span className="cover-glyph">{item.title.charAt(0).toUpperCase()}</span>
      <span className="cover-category">{item.category}</span>
    </div>
  );
}

export function Current() {
  return (
    <div className="catalog-preview">
      <article className="item-card">
        <a className="cover-link" href="#entry">
          <div className="item-cover"><Cover /></div>
        </a>
        <div className="item-meta">
          <h2 className="item-title"><a href="#entry">{item.title}</a></h2>
          <p className="item-description">{item.description}</p>
          <div className="tag-list">
            {item.tags.map((tag) => {
              const { group } = splitTag(tag);
              return <span className={`tag-pill tag-${group}`} key={tag}>{prettyTag(tag)}</span>;
            })}
          </div>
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
