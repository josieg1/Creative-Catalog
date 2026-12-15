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
  title = 'Nothing on this shelf yet.',
  description = 'Try a different search, shelf, or tag combination.',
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
      <PixelIcon name="searchRemove" className="pixel-icon--lg" />
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && <Button variant="secondary" onClick={onAction}>{actionLabel}</Button>}
    </section>
  );
}

export function ErrorState({
  title = 'Couldn’t load the catalog.',
  description = 'Check your connection and try again.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <section className="cc-feedback-error" role="alert">
      <PixelIcon name="cloudOff" className="pixel-icon--lg" />
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && <Button onClick={onRetry}><PixelIcon name="refresh" /> Try again</Button>}
    </section>
  );
}

export function SuccessState({ children }: { children: string }) {
  return <p className="cc-feedback-success" role="status"><PixelIcon name="check" className="pixel-icon--sm" /> {children}</p>;
}
