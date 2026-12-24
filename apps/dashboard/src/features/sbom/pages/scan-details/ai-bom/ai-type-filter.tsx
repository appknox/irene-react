import { akMT } from '@irene/translations/intl';

import { SbomColumnFilter } from '../column-filter';
import { useScanFilters } from '../filters-context';

/**
 * The component type column's filter on the AI-BOM tab. Tokenizers, configs and
 * supporting files are one choice, "Supporting Artifact".
 */
export function AiTypeHeader() {
  const { params, onChange } = useScanFilters();

  return (
    <SbomColumnFilter
      name="ai-type"
      title={akMT('sbomModule.componentType')}
      options={[
        { value: '', label: akMT('all') },
        { value: 'model', label: akMT('sbomModule.aiTypeLabel.model') },
        { value: 'library', label: akMT('sbomModule.aiTypeLabel.library') },
        { value: 'cloud_endpoint', label: akMT('sbomModule.aiTypeLabel.cloudEndpoint') },
        { value: 'platform_managed_ai', label: akMT('sbomModule.aiTypeLabel.platformManagedAi') },
        { value: 'runtime_reference', label: akMT('sbomModule.aiTypeLabel.runtimeModelReference') },
        { value: 'supporting_artifact', label: akMT('sbomModule.supportingArtifact') },
      ]}
      selected={params.aiArtifactClass}
      onSelect={(aiArtifactClass) => onChange({ aiArtifactClass, offset: 0 })}
      panelClassName="w-49 min-w-49"
    />
  );
}
