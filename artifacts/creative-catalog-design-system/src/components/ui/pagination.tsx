import { PixelIcon } from './pixel-icon';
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
        <PixelIcon name="arrowLeft" /> Previous
      </Button>
      <span aria-live="polite">Page {page}</span>
      <Button type="button" variant="secondary" onClick={() => onPageChange(page + 1)} disabled={!hasNext}>
        Next <PixelIcon name="arrowRight" />
      </Button>
    </nav>
  );
}
