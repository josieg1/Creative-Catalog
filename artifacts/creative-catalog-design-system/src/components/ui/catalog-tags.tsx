import { useId, useState } from 'react';
import { PixelIcon } from './pixel-icon';

export const tagGroups = [
  'topic',
  'medium',
  'format',
  'era',
  'place',
  'creator',
  'source',
  'source-type',
  'collection-type',
] as const;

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

function TagChip({ tag }: { tag: string }) {
  const { group, value } = splitTag(tag);
  return (
    <span className={`cc-tag cc-tag--${group}`}>
      <span className="cc-tag-prefix">{group.replaceAll('-', ' ')}</span>
      <span>{value.replaceAll('-', ' ')}</span>
    </span>
  );
}

export function TagList({
  tags,
  compact = false,
}: {
  tags: string[];
  compact?: boolean;
}) {
  if (!tags?.length) return <span className="cc-tag-empty">No tags yet</span>;
  if (compact) return <CompactTagList tags={tags} />;

  return (
    <div className="cc-tag-list" aria-label="Resource tags">
      {tags.map((tag) => (
        <TagChip tag={tag} key={tag} />
      ))}
    </div>
  );
}

function CompactTagList({ tags }: { tags: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const featuredTags = [
    tags.find((tag) => tag.startsWith('topic:')),
    tags.find((tag) => tag.startsWith('medium:')),
  ].filter((tag): tag is string => Boolean(tag));

  for (const tag of tags) {
    if (featuredTags.length >= 2) break;
    if (!featuredTags.includes(tag)) featuredTags.push(tag);
  }

  const remainingTags = tags.filter((tag) => !featuredTags.includes(tag));
  const secondaryId = `cc-compact-tags-${id}`;

  return (
    <div className="cc-tag-list cc-tag-list--compact" aria-label="Resource tags">
      {featuredTags.map((tag) => (
        <TagChip tag={tag} key={tag} />
      ))}
      {remainingTags.length > 0 && (
        <>
          <button
            className="cc-tag-count"
            type="button"
            aria-expanded={expanded}
            aria-controls={secondaryId}
            aria-label={expanded
              ? `Hide ${remainingTags.length} additional ${remainingTags.length === 1 ? 'tag' : 'tags'}`
              : `Show ${remainingTags.length} additional ${remainingTags.length === 1 ? 'tag' : 'tags'}`}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? `−${remainingTags.length}` : `+${remainingTags.length}`}
          </button>
          {expanded && (
            <div className="cc-tag-list--additional" id={secondaryId}>
              {remainingTags.map((tag) => (
                <TagChip tag={tag} key={tag} />
              ))}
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

export function TagPicker({
  selected,
  suggestions,
  onChange,
  idPrefix,
  mode = 'edit',
}: TagPickerProps) {
  const [newValues, setNewValues] = useState<Record<TagGroup, string>>(() => emptyGroupValues(''));
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<TagGroup, boolean>>(() => emptyGroupValues(false));
  const [showAll, setShowAll] = useState<Record<TagGroup, boolean>>(() => emptyGroupValues(false));
  const filtered = suggestions.filter(({ tag }) => {
    const { group, value } = splitTag(tag);
    return (tagGroups as readonly string[]).includes(group) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
  });

  const toggle = (tag: string) => {
    const next = selected.includes(tag)
      ? selected.filter((item) => item !== tag)
      : [...selected, tag];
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
    <div className={`cc-tag-picker ${mode === 'filter' ? 'cc-tag-picker--filter' : ''}`}>
      {mode === 'edit' && (
        <p className="cc-tag-picker-note">
          Tags add detail across shelves. Choose a group, then select a suggestion or add a new value.
        </p>
      )}
      <div className="cc-tag-search">
        <label className="cc-field-label" htmlFor={`${idPrefix}-tag-search`}>Find a tag</label>
        <div className="cc-tag-search-control">
          <input
            id={`${idPrefix}-tag-search`}
            type="search"
            value={search}
            onChange={(event) => {
              const value = event.target.value;
              setSearch(value);
              setOpenGroups(emptyGroupValues(Boolean(value.trim())));
            }}
            placeholder="Search all tag values…"
            aria-label="Search tags"
          />
          {search && (
            <button
              type="button"
              onClick={() => { setSearch(''); setOpenGroups(emptyGroupValues(false)); }}
              aria-label="Clear tag search"
            >
              <PixelIcon name="close" />
            </button>
          )}
        </div>
      </div>
      {selected.length > 0 && (
        <div className="cc-selected-tags" aria-label="Selected tags">
          {selected.map((tag) => (
            <button key={tag} type="button" onClick={() => toggle(tag)} aria-label={`Remove ${prettyTag(tag)}`}>
              {prettyTag(tag)} <PixelIcon name="close" />
            </button>
          ))}
          {mode === 'filter' && (
            <button type="button" className="cc-clear-tags" onClick={() => onChange([])}>Clear tags</button>
          )}
        </div>
      )}
      {!normalizedSearch && mode === 'filter' && (
        <p className="cc-tag-quick-note">Popular tags · choose a group to explore more</p>
      )}
      {mode === 'filter' && (
        <p className="cc-tag-filter-logic">Results must match every selected tag.</p>
      )}
      {tagGroups.map((group) => {
        const groupTags = filtered
          .filter(({ tag }) => splitTag(tag).group === group)
          .filter(({ tag }) => !normalizedSearch
            || splitTag(tag).value.replaceAll('-', ' ').includes(normalizedSearch)
            || tag.toLowerCase().includes(normalizedSearch))
          .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
        const isOpen = openGroups[group];
        const visibleTags = normalizedSearch || showAll[group] ? groupTags : groupTags.slice(0, 5);
        return (
          <section className="cc-tag-group" key={group}>
            <button
              type="button"
              className="cc-tag-group-toggle"
              aria-expanded={isOpen}
              onClick={() => setOpenGroups((current) => ({ ...current, [group]: !current[group] }))}
            >
              <span>{group.replaceAll('-', ' ')}</span>
              <span className="cc-tag-group-count">{groupTags.length}</span>
            </button>
            {isOpen && (
              <div className="cc-tag-group-body">
                <div className="cc-tag-suggestions">
                  {visibleTags.map(({ tag, count }) => {
                    const active = selected.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        className={`cc-tag-option ${active ? 'is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() => toggle(tag)}
                      >
                        <span>{splitTag(tag).value.replaceAll('-', ' ')}</span>
                        <span className="cc-tag-option-meta">
                          {mode === 'filter' ? count : active ? <PixelIcon name="check" /> : <PixelIcon name="plus" />}
                        </span>
                      </button>
                    );
                  })}
                  {!groupTags.length && (
                    <p className="cc-tag-no-options">
                      {normalizedSearch ? `No ${group} tags match “${search}”.` : `No ${group} tags in the collection yet.`}
                    </p>
                  )}
                </div>
                {!normalizedSearch && groupTags.length > 5 && (
                  <button
                    type="button"
                    className="cc-tag-show-more"
                    onClick={() => setShowAll((current) => ({ ...current, [group]: !current[group] }))}
                  >
                    {showAll[group] ? 'Show fewer' : `Show all ${groupTags.length} ${group} tags`}
                  </button>
                )}
                {mode === 'edit' && (
                  <div className="cc-tag-add-row">
                    <input
                      value={newValues[group]}
                      onChange={(event) => setNewValues((current) => ({ ...current, [group]: event.target.value }))}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addNew(group);
                        }
                      }}
                      placeholder={`Add a ${group} value`}
                      aria-label={`New ${group} tag`}
                    />
                    <button
                      type="button"
                      onClick={() => addNew(group)}
                      disabled={!newValues[group].trim() || selected.length >= 12}
                      aria-label={`Add ${group} tag`}
                    >
                      <PixelIcon name="plus" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
      {mode === 'edit' && (
        <p className="cc-field-hint">{selected.length}/12 tags · Values are saved as group:kebab-case.</p>
      )}
    </div>
  );
}
