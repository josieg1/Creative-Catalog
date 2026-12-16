import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { CatalogCategory } from '@workspace/api-client-react';
import {
  getGetCatalogCategoriesQueryKey,
  getGetOwnerSessionQueryKey,
  useCreateCatalogCategory,
} from '@workspace/api-client-react';
import { CategoryIcon } from '@workspace/creative-catalog-design-system/components/ui/category-icon';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import { loadPixelIconLibrary, type PixelLibraryIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon-library';

type Props = {
  idPrefix: string;
  value: string;
  onChange: (shelf: string) => void;
  categories: CatalogCategory[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  owner: boolean;
};

const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ');

/** Main shelf field shared by item forms. Only catalog-backed values can be selected. */
export function ShelfSelector({ idPrefix, value, onChange, categories, isLoading, isError, onRetry, owner }: Props) {
  const queryClient = useQueryClient();
  const createCategory = useCreateCatalogCategory();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [icons, setIcons] = useState<PixelLibraryIcon[]>([]);
  const [iconsLoading, setIconsLoading] = useState(false);
  const [iconLoadAttempted, setIconLoadAttempted] = useState(false);
  const [iconError, setIconError] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<PixelLibraryIcon | null>(null);
  const [createError, setCreateError] = useState('');

  useEffect(() => {
    if (!creating || icons.length || iconsLoading || iconLoadAttempted) return;
    setIconLoadAttempted(true);
    setIconsLoading(true);
    void loadPixelIconLibrary().then(setIcons).catch(() => setIconError('Icon choices could not be loaded. Close and reopen the create shelf form to retry.'))
      .finally(() => setIconsLoading(false));
  }, [creating, icons.length, iconsLoading, iconLoadAttempted]);

  const filteredIcons = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? icons.filter((icon) => `${icon.id} ${icon.exportName}`.toLowerCase().includes(term)) : icons;
  }, [icons, search]);
  const normalizedName = normalizeName(name);
  const duplicate = categories.some((category) => category.name.toLowerCase() === normalizedName.toLowerCase());

  const submitCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!normalizedName || !selectedIcon || duplicate || isLoading || isError) return;
    setCreateError('');
    createCategory.mutate({ data: { name: normalizedName, iconId: selectedIcon.id } }, {
      onSuccess: async (category) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetCatalogCategoriesQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetOwnerSessionQueryKey() }),
        ]);
        onChange(category.name);
        setCreating(false);
        setName('');
        setSearch('');
        setSelectedIcon(null);
      },
      onError: () => setCreateError('This shelf could not be created. Your entry is still here; try again.'),
    });
  };

  return (
    <div className="form-field shelf-selector" data-testid={`${idPrefix}-main-shelf`}>
      <div className="shelf-selector-control">
        <select
          id={`${idPrefix}-main-shelf-select`}
          className="cc-input"
          value={categories.some((category) => category.name === value) ? value : ''}
          required
          disabled={isLoading || isError || !categories.length}
          onChange={(event) => onChange(event.target.value)}
          data-testid={`select-${idPrefix}-main-shelf`}
          aria-describedby={`${idPrefix}-shelf-status`}
        >
          <option value="" disabled>{isLoading ? 'Loading shelves…' : isError ? 'Shelves unavailable' : 'Choose a shelf'}</option>
          {categories.map((category) => (
            <option value={category.name} key={category.id}>{category.name}</option>
          ))}
        </select>
      </div>
      <div id={`${idPrefix}-shelf-status`} role={isError ? 'alert' : 'status'} aria-live="polite" className="field-hint" data-testid={`status-${idPrefix}-shelves`}>
        {isLoading && 'Loading shelves…'}
        {isError && <>Shelves could not be loaded. <button type="button" className="btn btn-text" onClick={onRetry} data-testid={`button-retry-${idPrefix}-shelves`}>Retry</button></>}
        {!isLoading && !isError && categories.length === 0 && 'No shelves are available yet.'}
        {!isLoading && !isError && categories.length > 0 && !categories.some((category) => category.name === value) && value && `Choose a shelf to replace “${value}”.`}
      </div>
      {owner && !creating && (
        <button type="button" className="btn btn-outlined cc-target" onClick={() => { setCreating(true); setIconLoadAttempted(false); setIconError(''); }} data-testid={`button-create-${idPrefix}-shelf`}>
          <PixelIcon name="plus" /> Create shelf
        </button>
      )}
      {owner && creating && (
        <form className="shelf-create-form" onSubmit={submitCreate} data-testid={`form-create-${idPrefix}-shelf`}>
          <label htmlFor={`${idPrefix}-new-shelf-name`}>New shelf name</label>
          <input id={`${idPrefix}-new-shelf-name`} className="cc-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required data-testid={`input-${idPrefix}-new-shelf-name`} />
          {duplicate && <p className="field-hint" role="status" data-testid={`status-${idPrefix}-shelf-duplicate`}>A shelf with this name already exists. Choose it from the list above.</p>}
          <label htmlFor={`${idPrefix}-icon-search`}>Find a pixel icon</label>
          <input id={`${idPrefix}-icon-search`} className="cc-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search icon names" data-testid={`input-${idPrefix}-shelf-icon-search`} />
          {iconsLoading && <p className="field-hint" role="status" data-testid={`status-${idPrefix}-icons-loading`}>Loading icon library…</p>}
          {iconError && <div className="form-error" role="alert" data-testid={`status-${idPrefix}-icons-error`}>{iconError} <button type="button" className="btn btn-text" onClick={() => { setIconError(''); setIconLoadAttempted(false); }} data-testid={`button-retry-${idPrefix}-icons`}>Retry</button></div>}
          {!iconsLoading && !iconError && (
            <div className="shelf-icon-options" role="group" aria-label="Choose shelf icon" data-testid={`group-${idPrefix}-shelf-icons`}>
              {filteredIcons.length ? filteredIcons.map((icon) => (
                <button
                  type="button"
                  key={icon.id}
                  className={`shelf-icon-option cc-target${selectedIcon?.id === icon.id ? ' selected' : ''}`}
                  aria-pressed={selectedIcon?.id === icon.id}
                  aria-label={`${icon.id}${selectedIcon?.id === icon.id ? ', selected' : ''}`}
                  onClick={() => setSelectedIcon(icon)}
                  data-testid={`button-${idPrefix}-shelf-icon-${icon.id}`}
                >
                  <PixelIcon icon={icon.body} className="pixel-icon--sm" />
                  <span>{icon.id}</span>
                </button>
              )) : <p className="field-hint" role="status" data-testid={`status-${idPrefix}-icon-empty`}>No icons match that search.</p>}
            </div>
          )}
          {selectedIcon && <p className="field-hint shelf-selected-icon" role="status" data-testid={`status-${idPrefix}-selected-icon`}>
            Selected icon: <CategoryIcon iconId={selectedIcon.id} className="pixel-icon--sm" /> {selectedIcon.id}
          </p>}
          {createError && <p className="form-error" role="alert" data-testid={`status-${idPrefix}-shelf-create-error`}>{createError}</p>}
          <div className="form-actions">
            <button type="button" className="btn btn-outlined" onClick={() => { setCreating(false); setCreateError(''); }} data-testid={`button-cancel-${idPrefix}-shelf`}>Cancel</button>
            <button type="submit" className="btn cc-button--framed" disabled={createCategory.isPending || !normalizedName || !selectedIcon || duplicate || isLoading || isError} data-testid={`button-save-${idPrefix}-shelf`}>
              {createCategory.isPending ? 'Creating…' : 'Create and select'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
