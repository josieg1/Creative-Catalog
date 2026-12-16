import { Button } from '@workspace/creative-catalog-design-system/components/ui/button';
import { ChoiceGroup } from '@workspace/creative-catalog-design-system/components/ui/choice-group';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';

export type ViewMode = 'grid' | 'list';

export const demoTags = [
  'Topic: visual culture',
  'Medium: printed matter',
  'Era: 1970s',
];

export function FilterTrigger({ count = demoTags.length }: { count?: number }) {
  return (
    <Button type="button" variant="outline" className="filter-trigger cc-target">
      <PixelIcon name="sliders" />
      <span>Filters</span>
      {count > 0 && <span className="filter-trigger-count">{count}</span>}
    </Button>
  );
}

export function ViewModeControls({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}) {
  return (
    <ChoiceGroup
      label="Layout"
      value={value}
      onChange={onChange}
      options={[
        { value: 'grid', label: <><PixelIcon name="grid" /><span className="filter-choice-label">Grid</span></> },
        { value: 'list', label: <><PixelIcon name="list" /><span className="filter-choice-label">List</span></> },
      ]}
    />
  );
}

export function AppliedTag({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button type="button" className="filter-chip cc-target" onClick={onRemove} aria-label={`Remove ${label}`}>
      <span>{label}</span>
      <PixelIcon name="close" />
    </button>
  );
}

export function ClearAll({ onClick }: { onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" className="cc-target" onClick={onClick}>
      Clear all
    </Button>
  );
}
