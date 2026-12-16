import { CategoryIcon, groupIcons, shelfIcons } from '../../components/ui/category-icon';
import { PixelIcon } from '../../components/ui/pixel-icon';

/** Shelf groups as the catalog shows them, with the shelves each holds. */
const groups: Array<{ id: string; name: string; shelves: string[] }> = [
  { id: 'print-paper', name: 'Print & Paper', shelves: ['Advertising & Magazines', 'Cards & Stationery', 'Editorial & Print', 'Ephemera', 'Packaging', 'Posters', 'Signs'] },
  { id: 'design-type', name: 'Design & Type', shelves: ['Graphic Design', 'Typography', 'Font Foundries', 'Illustration & Collage', 'Patterns & Motifs', 'Data & Diagrams'] },
  { id: 'screen-motion', name: 'Screen & Motion', shelves: ['Moving Image', 'Motion Design', 'Motion Type Search', 'Digital Interfaces', 'Website Inspiration'] },
  { id: 'art-space-stage', name: 'Art, Space & Stage', shelves: ['Exhibitions', 'Collectible Artworks', 'Light Installations', 'Live Visuals & Stage Design', 'Architecture & Interiors'] },
  { id: 'culture-everyday-life', name: 'Culture & Everyday Life', shelves: ['Photography', 'Fashion', 'Music', 'Games, Toys & Kids', 'Sports & Movement', 'Travel & Transit'] },
  { id: 'tools-directories', name: 'Tools & Directories', shelves: ['Tools', 'Creative Tools', 'Moodboards/Directories', 'Studios', 'Blog Roll', 'Compilations'] },
];

export function CategoryIconsDemo() {
  const paired = Object.keys(shelfIcons).length;
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Category icons · {paired} shelves, {Object.keys(groupIcons).length - 1} groups</p>
        <p className="cc-body-copy">
          Every shelf and shelf group is paired with one pixel icon, in <code>components/ui/category-icon</code>. The catalog shows
          them in the sidebar, the results heading, the pill under each listing and the item page. A shelf without a pairing
          uses its group&rsquo;s icon; an unknown group uses <em>Other</em>. Owner-created shelves can use any icon from the full library.
        </p>
        <div className="cc-category-sample">
          <span className="cc-category-pill"><CategoryIcon shelf="Music" className="pixel-icon--sm" />Music</span>
          <span className="cc-category-pill"><CategoryIcon shelf="A new shelf" groupId="design-type" className="pixel-icon--sm" />A new shelf (group icon)</span>
          <span className="cc-category-pill"><CategoryIcon className="pixel-icon--sm" />Other</span>
        </div>
      </section>
      {groups.map((group) => (
        <section className="cc-demo-panel" key={group.id}>
          <p className="cc-eyebrow cc-category-group"><PixelIcon icon={groupIcons[group.id]} />{group.name}</p>
          <div className="cc-library-grid">
            {group.shelves.map((shelf) => (
              <figure className="cc-library-cell" key={shelf}>
                <CategoryIcon shelf={shelf} groupId={group.id} className="pixel-icon--lg" />
                <span>{shelf}</span>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
