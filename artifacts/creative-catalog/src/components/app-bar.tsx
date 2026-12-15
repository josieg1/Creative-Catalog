import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';

type Props = {
  /** Controlled search (catalog page). Without it, submitting searches the catalog. */
  search?: string;
  onSearchChange?: (value: string) => void;
};

export function AppBar({ search, onSearchChange }: Props) {
  const [, setLocation] = useLocation();
  const [draft, setDraft] = useState('');
  const controlled = search !== undefined && onSearchChange !== undefined;
  const value = controlled ? search : draft;
  const setValue = controlled ? onSearchChange : setDraft;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (controlled) return;
    const query = draft.trim();
    setLocation(query ? `/?search=${encodeURIComponent(query)}` : '/');
  };

  return (
    <header className="app-bar">
      <Link href="/" className="brand state" data-testid="link-home" aria-label="Creative Catalog home">
        <span className="brand-mark"><PixelIcon name="book" /></span>
        <span className="brand-name">Creative Catalog</span>
      </Link>
      <form className="search-bar" role="search" onSubmit={submit}>
        <PixelIcon name="search" />
        <input
          type="search"
          placeholder="Search archives, topics, creators…"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          data-testid="input-search"
          aria-label="Search catalog"
        />
        {value && (
          <button type="button" className="icon-btn state" onClick={() => setValue('')} aria-label="Clear search" data-testid="button-clear-search">
            <PixelIcon name="close" />
          </button>
        )}
      </form>
      <div className="app-bar-actions" />
    </header>
  );
}
