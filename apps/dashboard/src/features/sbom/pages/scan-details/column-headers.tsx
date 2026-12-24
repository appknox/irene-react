import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { SBOM_FINDING_EXPOSURE } from '@/features/sbom/utils/reachability';

import { SbomColumnFilter } from './column-filter';
import { useScanFilters } from './filters-context';

/**
 * The component type column's filter. ML models are not offered: they are listed
 * on the AI-BOM tab.
 */
export function ComponentTypeHeader() {
  const { params, onChange } = useScanFilters();
  const { FRAMEWORK, LIBRARY, FILE } = ENUMS.SBOM_COMPONENT_TYPE;

  return (
    <SbomColumnFilter
      name="type"
      title={akMT('sbomModule.componentType')}
      options={[
        { value: '', label: akMT('all') },
        { value: String(FRAMEWORK), label: akMT('framework') },
        { value: String(LIBRARY), label: akMT('library') },
        { value: String(FILE), label: akMT('file') },
      ]}
      selected={params.componentType > -1 ? String(params.componentType) : null}
      onSelect={(value) =>
        onChange({ componentType: value === null ? -1 : Number(value), offset: 0 })
      }
    />
  );
}

/** The dependency type column's filter: direct components are those that are not dependencies. */
export function DependencyTypeHeader() {
  const { params, onChange } = useScanFilters();

  return (
    <SbomColumnFilter
      name="dependency-type"
      title={akMT('dependencyType')}
      options={[
        { value: '', label: akMT('all') },
        { value: 'false', label: akMT('dependencyTypes.direct') },
        { value: 'true', label: akMT('dependencyTypes.transitive') },
      ]}
      selected={params.isDependency}
      onSelect={(isDependency) => onChange({ isDependency, offset: 0 })}
    />
  );
}

/** The reachability column's filter, by exposure. */
export function ReachabilityHeader() {
  const { params, onChange } = useScanFilters();
  const { CONFIRMED, POTENTIAL, NONE_OBSERVED, UNKNOWN, UNSUPPORTED } = SBOM_FINDING_EXPOSURE;

  return (
    <SbomColumnFilter
      name="reachability"
      title={akMT('sbomModule.reachability.title')}
      options={[
        { value: '', label: akMT('all') },
        { value: CONFIRMED, label: akMT('sbomModule.reachability.pathFound') },
        { value: POTENTIAL, label: akMT('sbomModule.reachability.potential') },
        { value: NONE_OBSERVED, label: akMT('sbomModule.reachability.noPathFound') },
        { value: UNKNOWN, label: akMT('sbomModule.reachability.inconclusive') },
        { value: UNSUPPORTED, label: akMT('sbomModule.reachability.unsupported') },
      ]}
      selected={params.reachability}
      onSelect={(reachability) => onChange({ reachability, offset: 0 })}
    />
  );
}
