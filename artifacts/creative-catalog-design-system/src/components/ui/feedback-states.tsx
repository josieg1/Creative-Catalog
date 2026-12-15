import { PixelIcon } from './pixel-icon';
import { Button } from './button';

export function LoadingState({ label = 'Gathering the shelves' }: { label?: string }) {
  return (
    <div className="cc-feedback-loading" role="status" aria-label={label}>
      <span className="cc-feedback-cover cc-skeleton" />
      <span className="cc-skeleton cc-skeleton-line" />
      <span className="cc-skeleton cc-skeleton-line cc-skeleton-line--short" />
      <span className="cc-feedback-loading-label">{label}</span>
    </div>
  );
}

export function EmptyState({
  title = 'A fresh shelf, waiting.',
  description = 'Be the first to add a good find to the collection.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section className="cc-feedback-empty">
      <PixelIcon name="book" className="pixel-icon--lg" />
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && <Button onClick={onAction}>{actionLabel}</Button>}
    </section>
  );
}

export function ErrorState({
  title = 'The shelves are out of reach.',
  description = 'We could not load the catalog just now. Give it another try.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <section className="cc-feedback-error" role="alert">
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && <Button onClick={onRetry}><PixelIcon name="refresh" /> Try again</Button>}
    </section>
  );
}

export function SuccessState({ children }: { children: string }) {
  return <p className="cc-feedback-success" role="status"><span aria-hidden="true">✓</span> {children}</p>;
}
