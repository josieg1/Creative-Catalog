import { useState } from 'react';
import { Link } from 'wouter';
import { PixelIcon } from '@workspace/creative-catalog-design-system/components/ui/pixel-icon';

export const tagGroups = ['topic', 'medium', 'format', 'era', 'place', 'creator', 'source', 'source-type', 'collection-type'] as const;
export type TagGroup = (typeof tagGroups)[number];

function emptyGroupValues<T>(value: T): Record<TagGroup, T> {
  return Object.fromEntries(tagGroups.map((group) => [group, value])) as Record<TagGroup, T>;
}

export function splitTag(tag: string) {
  const [group, ...parts] = tag.split(':');
  return { group, value: parts.join(':') };
}

export function tagValue(tag: string) {
  return splitTag(tag).value.replaceAll('-', ' ');
}

export function tagGroupLabel(group: string) {
  return group.replaceAll('-', ' ');
}

export function prettyTag(tag: string) {
  const { group } = splitTag(tag);
  return `${tagGroupLabel(group)}: ${tagValue(tag)}`;
}

const testIdFor = (tag: string) => tag.replace(/[^a-z0-9]+/gi, '-');

/** Read-only tags as assist chips: muted group name, then the value. */
export function TagList({
  tags,
  testId = 'tag',
  limit,
  getTagHref,
}: {
  tags: string[];
  testId?: string;
  limit?: number;
  getTagHref?: (tag: string) => string;
}) {
  if (!tags?.length) return <span className="tag-empty" data-testid={`${testId}-empty`}>No tags yet</span>;
  const shown = limit ? tags.slice(0, limit) : tags;
  return (
    <div className="chip-row" data-testid={`${testId}-list`}>
      {shown.map((tag) => (
        getTagHref ? (
          <Link
            className="chip chip-assist state"
            href={getTagHref(tag)}
            key={tag}
            title={prettyTag(tag)}
            data-testid={`${testId}-link-${testIdFor(tag)}`}
          >
            <span className="chip-group">{tagGroupLabel(splitTag(tag).group)}</span>
            <span>{tagValue(tag)}</span>
          </Link>
        ) : (
          <span className="chip chip-assist" key={tag} title={prettyTag(tag)} data-testid={`${testId}-${testIdFor(tag)}`}>
            <span className="chip-group">{tagGroupLabel(splitTag(tag).group)}</span>
            <span>{tagValue(tag)}</span>
          </span>
        )
      ))}
      {limit && tags.length > limit && <span className="chip chip-assist" aria-label={`${tags.length - limit} more tags`}>+{tags.length - limit}</span>}
    </div>
  );
}

type TagPickerProps = {
  selected: string[];
  suggestions: { tag: string; count: number }[];
  onChange: (tags: string[]) => void;
  idPrefix: string;
  mode?: 'filter' | 'edit';
};

export function TagPicker({ selected, suggestions, onChange, idPrefix, mode = 'edit' }: TagPickerProps) {
  const [newValues, setNewValues] = useState<Record<TagGroup, string>>(() => emptyGroupValues(''));
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<TagGroup, boolean>>(() => emptyGroupValues(false));
  const [showAll, setShowAll] = useState<Record<TagGroup, boolean>>(() => emptyGroupValues(false));
  const filtered = suggestions.filter(({ tag }) => {
    const { group, value } = splitTag(tag);
    return (tagGroups as readonly string[]).includes(group) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  });

  const toggle = (tag: string) => {
    const next = selected.includes(tag) ? selected.filter((item) => item !== tag) : [...selected, tag];
    onChange(next.slice(0, 12));
  };
  const addNew = (group: TagGroup) => {
    const value = newValues[group].trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!value) return;
    toggle(`${group}:${value}`);
    setNewValues((current) => ({ ...current, [group]: '' }));
  };
  const normalizedSearch = search.trim().toLowerCase();
  const isFilter = mode === 'filter';

  return (
    <div className="tag-picker" data-testid={`${idPrefix}-tag-picker`}>
      {!isFilter && <p className="tag-picker-note" data-testid={`${idPrefix}-tag-guidance`}>Tags add detail across categories. Open a group, then pick a suggestion or add your own.</p>}
      <div className="tag-search">
        <PixelIcon name="search" />
        <label className="sr-only" htmlFor={`${idPrefix}-search-input`}>Find a tag</label>
        <input id={`${idPrefix}-search-input`} type="search" value={search} onChange={(event) => {
          const value = event.target.value;
          setSearch(value);
          setOpenGroups(emptyGroupValues(Boolean(value.trim())));
        }} placeholder="Find a tag" data-testid={`${idPrefix}-search-tags`} />
        {search && <button type="button" className="icon-btn state" onClick={() => { setSearch(''); setOpenGroups(emptyGroupValues(false)); }} aria-label="Clear tag search" data-testid={`${idPrefix}-clear-tag-search`}><PixelIcon name="close" /></button>}
      </div>
      {!isFilter && selected.length > 0 && (
        <div className="tag-selected" aria-label="Selected tags" data-testid={`${idPrefix}-selected-tags`}>
          {selected.map((tag) => (
            <button key={tag} type="button" className="chip chip-input selected state" onClick={() => toggle(tag)} aria-label={`Remove ${prettyTag(tag)}`} data-testid={`${idPrefix}-remove-${testIdFor(tag)}`}>
              <span>{prettyTag(tag)}</span><PixelIcon name="close" />
            </button>
          ))}
        </div>
      )}
      {isFilter && <p className="tag-logic" data-testid={`${idPrefix}-filter-logic`}>Results match every tag you select.</p>}
      {tagGroups.map((group) => {
        const groupTags = filtered
          .filter(({ tag }) => splitTag(tag).group === group)
          .filter(({ tag }) => !normalizedSearch || tagValue(tag).includes(normalizedSearch) || tag.toLowerCase().includes(normalizedSearch))
          .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
        if (isFilter && !groupTags.length) return null;
        const isOpen = openGroups[group];
        const visibleTags = normalizedSearch || showAll[group] ? groupTags : groupTags.slice(0, 8);
        const selectedInGroup = selected.filter((tag) => splitTag(tag).group === group).length;
        return (
          <section key={group} data-testid={`${idPrefix}-group-${group}`}>
            <button type="button" className="tag-group-toggle state" aria-expanded={isOpen} onClick={() => setOpenGroups((current) => ({ ...current, [group]: !current[group] }))} data-testid={`${idPrefix}-toggle-${group}`}>
              <span>{tagGroupLabel(group)}</span>
              <span className="tag-group-meta">
                {selectedInGroup > 0 ? <span className="badge">{selectedInGroup}</span> : groupTags.length}
                <PixelIcon name="chevronDown" />
              </span>
            </button>
            {isOpen && (
              <div className="tag-group-body">
                <div className="chip-row">
                  {visibleTags.map(({ tag, count }) => {
                    const active = selected.includes(tag);
                    return (
                      <button type="button" key={tag} className={`chip state${active ? ' selected' : ''}`} aria-pressed={active} onClick={() => toggle(tag)} data-testid={`${idPrefix}-option-${testIdFor(tag)}`}>
                        {active && <PixelIcon name="check" />}
                        <span>{tagValue(tag)}</span>
                        {isFilter && <span className="chip-meta">{count}</span>}
                      </button>
                    );
                  })}
                  {!groupTags.length && <p className="tag-no-options" data-testid={`${idPrefix}-no-${group}`}>{normalizedSearch ? `No ${tagGroupLabel(group)} tags match “${search}”.` : `No ${tagGroupLabel(group)} tags yet.`}</p>}
                </div>
                {!normalizedSearch && groupTags.length > 8 && (
                  <div>
                    <button type="button" className="btn btn-text" onClick={() => setShowAll((current) => ({ ...current, [group]: !current[group] }))} data-testid={`${idPrefix}-show-${showAll[group] ? 'less' : 'all'}-${group}`}>
                      {showAll[group] ? 'Show fewer' : `Show all ${groupTags.length}`}
                    </button>
                  </div>
                )}
                {!isFilter && (
                  <div className="tag-add-row">
                    <input value={newValues[group]} onChange={(event) => setNewValues((current) => ({ ...current, [group]: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addNew(group); } }} placeholder={`New ${tagGroupLabel(group)} tag`} aria-label={`New ${tagGroupLabel(group)} tag`} data-testid={`${idPrefix}-new-${group}`} />
                    <button type="button" className="icon-btn state" onClick={() => addNew(group)} disabled={!newValues[group].trim() || selected.length >= 12} aria-label={`Add ${tagGroupLabel(group)} tag`} data-testid={`${idPrefix}-add-${group}`}><PixelIcon name="plus" /></button>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
      {!isFilter && <p className="field-hint" data-testid={`${idPrefix}-tag-count`}>{selected.length}/12 tags</p>}
    </div>
  );
}
