import { useState } from 'react';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';
import type { CatalogItem } from '@workspace/api-client-react';

/** Shared collection types (kept in step with the API's catalog-collection-types.ts). */
const collectionTypeSuggestions = ['Archive', 'Collection', 'Index', 'Directory', 'Gallery', 'Moodboard', 'Library', 'Publication', 'Portfolio', 'Tool', 'Shop'];

export type CatalogFacetFormValues = Pick<
  CatalogItem,
  'topics' | 'mediums' | 'formats' | 'periods' | 'dateStart' | 'dateEnd' | 'places' | 'creators' | 'sourceType' | 'collectionType'
>;

type Props = {
  value: CatalogFacetFormValues;
  onChange: (value: CatalogFacetFormValues) => void;
  idPrefix: string;
  defaultOpen?: boolean;
  onRefreshMetadata?: () => void;
  refreshingMetadata?: boolean;
};

function listText(values: string[] | null | undefined) {
  return values?.join(', ') ?? '';
}

function parseList(value: string) {
  return [...new Set(value.split(',').map((part) => part.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 12);
}

export default function CatalogFacetEditor({
  value,
  onChange,
  idPrefix,
  defaultOpen = false,
  onRefreshMetadata,
  refreshingMetadata = false,
}: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const filledCount = [
    value.topics.length,
    value.mediums.length,
    value.formats.length,
    value.periods.length,
    value.dateStart != null || value.dateEnd != null ? 1 : 0,
    value.places.length,
    value.creators.length,
    value.sourceType ? 1 : 0,
    value.collectionType ? 1 : 0,
  ].filter(Boolean).length;

  const listField = (field: 'topics' | 'mediums' | 'formats' | 'periods' | 'places' | 'creators', label: string) => (
    <div className="form-field">
      <label htmlFor={`${idPrefix}-${field}`}>{label}</label>
      <input
        id={`${idPrefix}-${field}`}
        value={listText(value[field])}
        onChange={(event) => onChange({ ...value, [field]: parseList(event.target.value) })}
        maxLength={1000}
        data-testid={`${idPrefix}-${field}`}
      />
    </div>
  );

  return (
    <details
      className="facet-editor"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
      data-testid={`${idPrefix}-facet-editor`}
    >
      <summary className="state">
        <span>Catalog details</span>
        <span className="facet-meta">{filledCount} of 9 filled <PixelIcon name="chevronDown" /></span>
      </summary>
      <div className="facet-editor-body">
      <span className="field-hint">Structured details that organize the collection beyond its category. Separate multiple values with commas.</span>
      {onRefreshMetadata && (
        <button
          className="btn btn-tonal"
          type="button"
          onClick={onRefreshMetadata}
          disabled={refreshingMetadata}
          data-testid={`${idPrefix}-refresh-metadata`}
        >
          <PixelIcon name="refresh" className={refreshingMetadata ? 'spin' : undefined} />
          {refreshingMetadata ? 'Reading page…' : 'Refresh details from page'}
        </button>
      )}
      <div className="facet-grid">
        {listField('topics', 'Topics')}
        {listField('mediums', 'Mediums')}
        {listField('formats', 'Formats')}
        {listField('periods', 'Era or period')}
        <div className="form-field">
          <span className="field-label">Date range</span>
          <div className="facet-date-row">
            <label className="sr-only" htmlFor={`${idPrefix}-date-start`}>Start year</label>
            <input
              id={`${idPrefix}-date-start`}
              type="number"
              min={1000}
              max={2100}
              value={value.dateStart ?? ''}
              onChange={(event) => onChange({ ...value, dateStart: event.target.value ? Number(event.target.value) : null })}
              placeholder="From"
              data-testid={`${idPrefix}-date-start`}
            />
            <label className="sr-only" htmlFor={`${idPrefix}-date-end`}>End year</label>
            <input
              id={`${idPrefix}-date-end`}
              type="number"
              min={1000}
              max={2100}
              value={value.dateEnd ?? ''}
              onChange={(event) => onChange({ ...value, dateEnd: event.target.value ? Number(event.target.value) : null })}
              placeholder="To"
              data-testid={`${idPrefix}-date-end`}
            />
          </div>
        </div>
        {listField('places', 'Place')}
        {listField('creators', 'Creator')}
        <div className="form-field">
          <label htmlFor={`${idPrefix}-source-type`}>Source or institution type</label>
          <input
            id={`${idPrefix}-source-type`}
            value={value.sourceType ?? ''}
            onChange={(event) => onChange({ ...value, sourceType: event.target.value || null })}
            maxLength={80}
            placeholder="e.g. museum, library, independent archive"
            data-testid={`${idPrefix}-source-type`}
          />
        </div>
        <div className="form-field">
          <label htmlFor={`${idPrefix}-collection-type`}>Collection type</label>
          <input
            id={`${idPrefix}-collection-type`}
            value={value.collectionType ?? ''}
            onChange={(event) => onChange({ ...value, collectionType: event.target.value || null })}
            maxLength={80}
            list={`${idPrefix}-collection-types`}
            placeholder="e.g. archive, gallery, index"
            data-testid={`${idPrefix}-collection-type`}
          />
          <datalist id={`${idPrefix}-collection-types`}>
            {collectionTypeSuggestions.map((type) => <option key={type} value={type} />)}
          </datalist>
        </div>
      </div>
      </div>
    </details>
  );
}
