import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { SbomFile, SbomScanSummary } from '@irene/api/services/sbom';

import { SbomComponentTree } from '@/features/sbom/components/component-tree';
import { SbomSummaryBar } from '@/features/sbom/components/summary-bar';
import { isScanListFiltered, type ScanDetailsParams } from '@/features/sbom/utils/list-params';
import { hasReachability } from '@/relations/sbom';
import type { TreeExpansion } from '@/features/sbom/components/component-tree/use-tree-expansion';
import type { ScanDetailsChange } from '@/features/sbom/utils/scan-details-changes';

import { SbomComponentList } from './component-list';
import { SbomScanToolbar } from './toolbar';
import { useScanComponents } from './use-scan-components';
import { SbomViewSwitch } from './view-switch';

/** The scan's component counts. */
function ScanOverview({ summary }: Readonly<{ summary?: SbomScanSummary }>) {
  const items = [
    {
      iconName: 'material-symbols:summarize-outline',
      label: akMT('sbomModule.totalComponents'),
      value: summary?.componentCount || 0,
      isPrimary: true,
    },
    {
      iconName: 'solar:library-linear',
      label: akMT('library'),
      value: summary?.libraryCount || 0,
    },
    { iconName: 'mdi:frame', label: akMT('framework'), value: summary?.frameworkCount || 0 },
    {
      iconName: 'mdi:file-outline',
      label: akMT('file'),
      value: summary?.fileCount || 0,
      hideDivider: true,
    },
  ] as const;

  return (
    <div className="mt-3.5" data-test-sbom-scan-overview>
      <SbomSummaryBar items={[...items]} />
    </div>
  );
}

/** Props for the `SbomTab` component. */
interface SbomTabProps {
  file: SbomFile;
  /** Heads the dependency tree. */
  packageName: string;
  summary?: SbomScanSummary;
  params: ScanDetailsParams;
  /** The tree's open nodes, held above the tabs. */
  expansion: TreeExpansion;
  onChange: (change: ScanDetailsChange) => void;
}

/**
 * The SBOM tab: the counts, the Insights / Complete switch of a scan with
 * reachability, the search and view toggle, and the tree or the list.
 *
 * @param props.file - The completed scan.
 * @param props.packageName - The app's package name.
 * @param props.summary - Its component counts.
 * @param props.params - What the address narrows the view to.
 * @param props.expansion - The tree's open nodes.
 * @param props.onChange - Called with what a control sets.
 */
export function SbomTab({
  file,
  packageName,
  summary,
  params,
  expansion,
  onChange,
}: Readonly<SbomTabProps>) {
  const list = useScanComponents(file.id, params);
  const reachability = hasReachability(file);

  const isInsights = params.view === 'insights';

  const isInsightsEmpty =
    isInsights &&
    !list.isLoading &&
    !list.isRefused &&
    list.total === 0 &&
    !isScanListFiltered(params);

  const showSearch = isInsights ? !isInsightsEmpty : params.viewType === 'list';
  const showToolbar = !file.isOutdated && (showSearch || !isInsights);

  return (
    <div data-test-sbom-scan-sbom>
      {file.isOutdated && (
        <AkTypography variant="h5" className="mt-5.25 mb-1.75" data-test-sbom-scan-overview-title>
          {akMT('overview')}
        </AkTypography>
      )}

      <ScanOverview summary={summary} />

      {reachability && (
        <SbomViewSwitch
          opensOnInsights={params.opensOnInsights}
          view={params.view}
          totalCount={summary?.componentCount ?? 0}
          onChange={onChange}
        />
      )}

      {showToolbar && (
        <SbomScanToolbar
          params={params}
          isAttached={reachability}
          showSearch={showSearch}
          showToggle={!isInsights}
          canCollapse={expansion.canCollapse}
          onCollapseAll={expansion.collapseAll}
          onChange={onChange}
        />
      )}

      {params.viewType === 'tree' ? (
        <div data-test-sbom-scan-tree>
          <SbomComponentTree
            file={file}
            packageName={packageName}
            expandedKeys={expansion.expandedKeys}
            onExpandedChange={expansion.setExpandedKeys}
          />
        </div>
      ) : (
        <div className={cn(!showToolbar && 'mt-3.5')}>
          <SbomComponentList
            file={file}
            params={params}
            list={list}
            showReachability={reachability}
            onChange={onChange}
          />
        </div>
      )}
    </div>
  );
}
