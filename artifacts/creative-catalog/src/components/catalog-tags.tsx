import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';

export const tagGroups = ['topic', 'medium', 'format', 'era', 'place', 'creator', 'source', 'source-type', 'collection-type'] as const;
export type TagGroup = (typeof tagGroups)[number];

function emptyGroupValues<T>(value: T): Record<TagGroup, T> {
  return Object.fromEntries(tagGroups.map((group) => [group, value])) as Record<TagGroup, T>;
}

export function splitTag(tag: string) {
  const [group, ...parts] = tag.split(':');
  return { group, value: parts.join(':') };
}

export function prettyTag(tag: string) {
  const { group, value } = splitTag(tag);
  return `${group}: ${value.replaceAll('-', ' ')}`;
}

export function TagList({ tags, testId = 'tag', compact = false }: { tags: string[]; testId?: string; compact?: boolean }) {
  if (!tags?.length) return <span className="tag-empty" data-testid={`${testId}-empty`}>No tags yet</span>;
  if (compact) return <CompactTagList tags={tags} testId={testId} />;

  return (
    <div className="tag-list" data-testid={`${testId}-list`}>
      {tags.map((tag) => <span className={`tag-pill tag-${splitTag(tag).group}`} key={tag} data-testid={`${testId}-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>{prettyTag(tag)}</span>)}
    </div>
  );
}

function CompactTagList({ tags, testId }: { tags: string[]; testId: string }) {
  const [expanded, setExpanded] = useState(false);
  const featuredTags = [
    tags.find((tag) => tag.startsWith('topic:')),
    tags.find((tag) => tag.startsWith('medium:')),
  ].filter((tag): tag is string => Boolean(tag));

  for (const tag of tags) {
    if (featuredTags.length >= 2) break;
    if (!featuredTags.includes(tag)) featuredTags.push(tag);
  }

  const remainingTags = tags.filter((tag) => !featuredTags.includes(tag));
  const secondaryId = `${testId}-additional-tags`;

  return (
    <div className="tag-list tag-list-compact" data-testid={`${testId}-list`} aria-label="Entry tags">
      {featuredTags.map((tag) => <span className={`tag-pill tag-${splitTag(tag).group}`} key={tag} data-testid={`${testId}-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>{prettyTag(tag)}</span>)}
      {remainingTags.length > 0 && (
        <>
          <button
            className="tag-count"
            type="button"
            aria-expanded={expanded}
            aria-controls={secondaryId}
            aria-label={expanded ? `Hide ${remainingTags.length} additional ${remainingTags.length === 1 ? 'tag' : 'tags'}` : `Show ${remainingTags.length} additional ${remainingTags.length === 1 ? 'tag' : 'tags'}`}
            data-testid={`${testId}-toggle`}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? `−${remainingTags.length}` : `+${remainingTags.length}`}
          </button>
          {expanded && (
            <div className="tag-list-compact-secondary" id={secondaryId}>
              {remainingTags.map((tag) => <span className={`tag-pill tag-${splitTag(tag).group}`} key={tag} data-testid={`${testId}-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>{prettyTag(tag)}</span>)}
            </div>
          )}
        </>
      )}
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

  return (
    <div className={`tag-picker ${mode === 'filter' ? 'tag-picker-filter' : ''}`} data-testid={`${idPrefix}-tag-picker`}>
      {mode === 'edit' && <p className="tag-picker-note" data-testid={`${idPrefix}-tag-guidance`}>Tags add detail across shelves. Choose a group, then select a suggestion or add a new value.</p>}
      <div className="tag-search">
        <label className="tag-search-label" htmlFor={`${idPrefix}-search-input`}>Find a tag</label>
        <div className="tag-search-control">
          <input id={`${idPrefix}-search-input`} type="search" value={search} onChange={(event) => {
            const value = event.target.value;
            setSearch(value);
            setOpenGroups(emptyGroupValues(Boolean(value.trim())));
          }} placeholder="Search all tag values…" aria-label="Search tags" data-testid={`${idPrefix}-search-tags`} />
          {search && <button type="button" onClick={() => { setSearch(''); setOpenGroups(emptyGroupValues(false)); }} aria-label="Clear tag search" data-testid={`${idPrefix}-clear-tag-search`}><X size={13} /></button>}
        </div>
      </div>
      {selected.length > 0 && (
        <div className="selected-tags" aria-label="Selected tags" data-testid={`${idPrefix}-selected-tags`}>
          {selected.map((tag) => <button key={tag} type="button" className="selected-tag" onClick={() => toggle(tag)} aria-label={`Remove ${prettyTag(tag)}`} data-testid={`${idPrefix}-remove-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>
            {prettyTag(tag)} <X size={12} />
          </button>)}
          {mode === 'filter' && <button type="button" className="clear-tags" onClick={() => onChange([])} data-testid={`${idPrefix}-clear-tags`}>Clear tags</button>}
        </div>
      )}
      {!normalizedSearch && mode === 'filter' && <p className="tag-quick-note" data-testid={`${idPrefix}-popular-note`}>Popular tags · choose a group to explore more</p>}
      {mode === 'filter' && <p className="tag-filter-logic" data-testid={`${idPrefix}-filter-logic`}>Results must match every selected tag.</p>}
      {tagGroups.map((group) => {
        const groupTags = filtered
          .filter(({ tag }) => splitTag(tag).group === group)
          .filter(({ tag }) => !normalizedSearch || splitTag(tag).value.replaceAll('-', ' ').includes(normalizedSearch) || tag.toLowerCase().includes(normalizedSearch))
          .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
        const isOpen = openGroups[group];
        const visibleTags = normalizedSearch || showAll[group] ? groupTags : groupTags.slice(0, 5);
        return (
          <section className="tag-group" key={group} data-testid={`${idPrefix}-group-${group}`}>
            <button type="button" className="tag-group-heading tag-group-toggle" aria-expanded={isOpen} onClick={() => setOpenGroups((current) => ({ ...current, [group]: !current[group] }))} data-testid={`${idPrefix}-toggle-${group}`}>
              <span>{group.replaceAll('-', ' ')}</span><span className="tag-group-count">{groupTags.length}{isOpen ? ' · Hide' : ' · Open'}</span>
            </button>
            {isOpen && (
              <div className="tag-group-body">
                <div className="tag-suggestions">
                  {visibleTags.map(({ tag, count }) => {
                    const active = selected.includes(tag);
                    return <button type="button" key={tag} className={`tag-option ${active ? 'active' : ''}`} aria-pressed={active} onClick={() => toggle(tag)} data-testid={`${idPrefix}-option-${tag.replace(/[^a-z0-9]+/gi, '-')}`}>
                      <span>{splitTag(tag).value.replaceAll('-', ' ')}</span><span className="tag-option-meta">{mode === 'filter' ? count : active ? <Check size={12} /> : <Plus size={12} />}</span>
                    </button>;
                  })}
                  {!groupTags.length && <p className="tag-no-options" data-testid={`${idPrefix}-no-${group}`}>{normalizedSearch ? `No ${group} tags match “${search}”.` : `No ${group} tags in the collection yet.`}</p>}
                </div>
                {!normalizedSearch && groupTags.length > 5 && (
                  <button type="button" className="tag-show-more" onClick={() => setShowAll((current) => ({ ...current, [group]: !current[group] }))} data-testid={`${idPrefix}-show-${showAll[group] ? 'less' : 'all'}-${group}`}>
                    {showAll[group] ? 'Show fewer' : `Show all ${groupTags.length} ${group} tags`}
                  </button>
                )}
                {mode === 'edit' && (
                  <div className="tag-add-row">
                    <input value={newValues[group]} onChange={(event) => setNewValues((current) => ({ ...current, [group]: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addNew(group); } }} placeholder={`Add a ${group} value`} aria-label={`New ${group} tag`} data-testid={`${idPrefix}-new-${group}`} />
                    <button type="button" onClick={() => addNew(group)} disabled={!newValues[group].trim() || selected.length >= 12} aria-label={`Add ${group} tag`} data-testid={`${idPrefix}-add-${group}`}><Plus size={15} /></button>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
      {mode === 'edit' && <p className="field-hint" data-testid={`${idPrefix}-tag-count`}>{selected.length}/12 tags · Values are saved as group:kebab-case.</p>}
    </div>
  );
}
