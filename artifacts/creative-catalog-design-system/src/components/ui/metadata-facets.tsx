import { useState } from 'react';
import { PixelIcon } from './pixel-icon';
import { Button } from './button';
import { Input } from './input';

export type MetadataFacetValues = {
  topics: string[];
  mediums: string[];
  formats: string[];
  periods: string[];
  dateStart: number | null;
  dateEnd: number | null;
  places: string[];
  creators: string[];
  sourceType: string | null;
  collectionType: string | null;
};

type ListField = 'topics' | 'mediums' | 'formats' | 'periods' | 'places' | 'creators';

type Props = {
  value: MetadataFacetValues;
  onChange: (value: MetadataFacetValues) => void;
  idPrefix: string;
  defaultOpen?: boolean;
  onRefreshMetadata?: () => void;
  refreshingMetadata?: boolean;
};

const listFields: Array<[ListField, string]> = [
  ['topics', 'Topics'],
  ['mediums', 'Mediums'],
  ['formats', 'Formats'],
  ['periods', 'Era or period'],
  ['places', 'Place'],
  ['creators', 'Creator'],
];

function parseList(value: string) {
  return [...new Set(value.split(',').map((part) => part.trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 12);
}

export function MetadataFacets({
  value,
  onChange,
  idPrefix,
  defaultOpen = false,
  onRefreshMetadata,
  refreshingMetadata = false,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const filledCount = [
    ...listFields.map(([field]) => value[field].length),
    value.dateStart != null || value.dateEnd != null ? 1 : 0,
    value.sourceType ? 1 : 0,
    value.collectionType ? 1 : 0,
  ].filter(Boolean).length;

  return (
    <details className="cc-metadata-facets" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <span>Structured catalog details</span>
        <span>{filledCount} groups filled</span>
      </summary>
      <p className="cc-field-hint">These fields help organize the collection beyond its main shelf. Suggestions can be edited.</p>
      {onRefreshMetadata && (
        <Button type="button" variant="secondary" onClick={onRefreshMetadata} disabled={refreshingMetadata}>
          <PixelIcon name="refresh" className={refreshingMetadata ? 'cc-spinning' : ''} />
          {refreshingMetadata ? 'Reading page…' : 'Refresh creator and place details'}
        </Button>
      )}
      <div className="cc-facet-grid">
        {listFields.map(([field, label]) => (
          <div className="cc-field" key={field}>
            <label className="cc-field-label" htmlFor={`${idPrefix}-${field}`}>{label}</label>
            <Input
              id={`${idPrefix}-${field}`}
              value={value[field].join(', ')}
              onChange={(event) => onChange({ ...value, [field]: parseList(event.target.value) })}
              maxLength={1000}
              placeholder="Separate multiple values with commas"
            />
          </div>
        ))}
        <div className="cc-field">
          <span className="cc-field-label">Date range</span>
          <div className="cc-year-row">
            <label className="cc-sr-only" htmlFor={`${idPrefix}-date-start`}>Start year</label>
            <Input id={`${idPrefix}-date-start`} type="number" min={1000} max={2100} value={value.dateStart ?? ''} onChange={(event) => onChange({ ...value, dateStart: event.target.value ? Number(event.target.value) : null })} placeholder="From" />
            <label className="cc-sr-only" htmlFor={`${idPrefix}-date-end`}>End year</label>
            <Input id={`${idPrefix}-date-end`} type="number" min={1000} max={2100} value={value.dateEnd ?? ''} onChange={(event) => onChange({ ...value, dateEnd: event.target.value ? Number(event.target.value) : null })} placeholder="To" />
          </div>
          {value.dateStart != null && value.dateEnd != null && value.dateStart > value.dateEnd && (
            <p className="cc-form-error" role="alert">The start year must be earlier than or equal to the end year.</p>
          )}
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor={`${idPrefix}-source-type`}>Source or institution type</label>
          <Input id={`${idPrefix}-source-type`} value={value.sourceType ?? ''} onChange={(event) => onChange({ ...value, sourceType: event.target.value || null })} maxLength={80} placeholder="e.g. museum, library, independent archive" />
        </div>
        <div className="cc-field">
          <label className="cc-field-label" htmlFor={`${idPrefix}-collection-type`}>Collection type</label>
          <Input id={`${idPrefix}-collection-type`} value={value.collectionType ?? ''} onChange={(event) => onChange({ ...value, collectionType: event.target.value || null })} maxLength={80} placeholder="e.g. index, gallery, film archive" />
        </div>
      </div>
    </details>
  );
}
