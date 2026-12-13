import { useState } from 'react';
import { CatalogPagination } from '../../components/ui/pagination';
import { Guidelines } from '../parts';

export function PaginationDemo() {
  const [page, setPage] = useState(1);
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Catalog pages</p>
        <p className="cc-body-copy">Move through result pages. Boundary actions disable instead of disappearing.</p>
        <CatalogPagination page={page} hasPrevious={page > 1} hasNext={page < 5} onPageChange={setPage} />
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Keep the current page visible and announce page changes to assistive technology.' },
        { kind: 'do', text: 'Disable unavailable previous or next actions so their position stays predictable.' },
      ]} />
    </div>
  );
}
