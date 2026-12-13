import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from './button';

type Props = {
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPageChange: (page: number) => void;
};

export function CatalogPagination({ page, hasPrevious, hasNext, onPageChange }: Props) {
  return (
    <nav className="cc-pagination" aria-label="Catalog pages">
      <Button type="button" variant="secondary" onClick={() => onPageChange(page - 1)} disabled={!hasPrevious}>
        <ArrowLeft size={14} /> Previous
      </Button>
      <span aria-live="polite">Page {page}</span>
      <Button type="button" variant="secondary" onClick={() => onPageChange(page + 1)} disabled={!hasNext}>
        Next <ArrowRight size={14} />
      </Button>
    </nav>
  );
}
