import { useState } from 'react';
import { PixelIcon } from '../../components/ui/pixel-icon';
import { Input } from '../../components/ui/input';
import { Guidelines } from '../parts';

export function TextFieldDemo() {
  const [search, setSearch] = useState('');
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel cc-form-demo">
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="demo-title">Resource title <span>Required</span></label>
          <Input id="demo-title" defaultValue="The Printed Ephemera Archive" />
          <p className="cc-field-hint">Use the name shown by the archive when possible.</p>
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="demo-source">Archive link <span>Required</span></label>
          <Input id="demo-source" type="url" defaultValue="https://archive.org/" aria-invalid="true" aria-describedby="demo-source-error" />
          <p className="cc-field-error" id="demo-source-error">This preview shows the invalid field treatment.</p>
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="demo-number">Catalog number <span>Set by the catalog</span></label>
          <Input id="demo-number" unavailable defaultValue="" />
          <p className="cc-field-hint">Unavailable fields are dithered: the value is the system’s, not yours to edit.</p>
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor="demo-note">A note about it <span>Optional</span></label>
          <textarea id="demo-note" className="cc-textarea" rows={3} placeholder="What makes this one worth a visit?" />
          <p className="cc-field-hint">A brief note gives the next person context.</p>
        </div>
      </section>
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Search field</p>
        <label className="cc-search-box cc-search-box--demo">
          <PixelIcon name="search" />
          <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an archive, object, or idea…" aria-label="Search example" />
        </label>
        <p className="cc-field-hint">{search ? `Searching for “${search}”` : 'Type to see the field stay controlled and responsive.'}</p>
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Give every field a visible label; use placeholder text as an example, not as the only label.' },
        { kind: 'do', text: 'Keep help and error text adjacent to the field and connected with accessible descriptions.' },
      ]} />
    </div>
  );
}
