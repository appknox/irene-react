import { akMT } from '@irene/translations/intl';
import { SbomSummaryBar, type SbomSummaryBarItem } from '@/features/sbom/components/summary-bar';
import type { SbomAiSummary } from '@irene/api/services/sbom';

/**
 * The AI-BOM counts of a scan. The total is always shown; a type only when it
 * has components. Tokenizers, configs and supporting files count together.
 *
 * @param props.summary - The counts; nothing while they load or when they could not be read.
 */
export function SbomAiBomSummary({ summary }: Readonly<{ summary?: SbomAiSummary | null }>) {
  const byType = summary?.byType ?? {};

  const supporting =
    (byType['tokenizer'] ?? 0) + (byType['config'] ?? 0) + (byType['supporting'] ?? 0);

  const types: SbomSummaryBarItem[] = [
    {
      iconName: 'hugeicons:ai-brain-04',
      label: akMT('sbomModule.aiTypeLabel.model'),
      value: byType['model'] ?? 0,
    },
    {
      iconName: 'material-symbols:cloud-outline',
      label: akMT('sbomModule.aiTypeLabel.cloudEndpoint'),
      value: byType['cloud_endpoint'] ?? 0,
    },
    {
      iconName: 'solar:library-linear',
      label: akMT('sbomModule.aiTypeLabel.library'),
      value: byType['library'] ?? 0,
    },
    {
      iconName: 'hugeicons:api',
      label: akMT('sbomModule.aiTypeLabel.platformManagedAi'),
      value: byType['platform_managed_ai'] ?? 0,
    },
    {
      iconName: 'solar:link-linear',
      label: akMT('sbomModule.aiTypeLabel.runtimeModelReference'),
      value: byType['runtime_reference'] ?? 0,
    },
    {
      iconName: 'material-symbols:token-outline',
      label: akMT('sbomModule.supportingArtifact'),
      value: supporting,
    },
  ];

  const items: SbomSummaryBarItem[] = [
    {
      iconName: 'material-symbols:summarize-outline',
      label: akMT('sbomModule.totalComponents'),
      value: summary?.total ?? 0,
      isPrimary: true,
    },
    ...types.filter((item) => Number(item.value) > 0),
  ];

  return (
    <div className="mt-3.5">
      <SbomSummaryBar
        items={items.map((item, index) => ({ ...item, hideDivider: index === items.length - 1 }))}
      />
    </div>
  );
}
