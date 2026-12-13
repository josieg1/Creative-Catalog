import { useState } from 'react';
import { MetadataFacets, type MetadataFacetValues } from '../../components/ui/metadata-facets';
import { Guidelines } from '../parts';

const initial: MetadataFacetValues = {
  topics: ['graphic design', 'publishing'],
  mediums: ['paper'],
  formats: ['archive'],
  periods: ['mid-century'],
  dateStart: 1950,
  dateEnd: 1975,
  places: ['New York'],
  creators: ['Mara'],
  sourceType: 'independent archive',
  collectionType: 'index',
};

export function MetadataFacetsDemo() {
  const [value, setValue] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 900);
  };
  return (
    <div className="cc-demo-stack">
      <section className="cc-demo-panel">
        <p className="cc-eyebrow">Progressive disclosure</p>
        <MetadataFacets value={value} onChange={setValue} idPrefix="facets-demo" defaultOpen onRefreshMetadata={refresh} refreshingMetadata={refreshing} />
      </section>
      <Guidelines items={[
        { kind: 'do', text: 'Keep the main category simple and reveal secondary facets only when they add useful context.' },
        { kind: 'do', text: 'Show how many facet groups have values before opening the detailed editor.' },
      ]} />
    </div>
  );
}
