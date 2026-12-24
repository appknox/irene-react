import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTabs, AkTabsContent, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import type { SbomFile, SbomScanSummary } from '@irene/api/services/sbom';

import {
  sbomFileQuery,
  sbomProjectQuery,
  sbomScanSummaryQuery,
} from '@/features/sbom/queries/sbom';

import {
  bomTabChange,
  changedScanDetailsSearch,
  type ScanDetailsChange,
} from '@/features/sbom/utils/scan-details-changes';

import { useTreeExpansion } from '@/features/sbom/components/component-tree/use-tree-expansion';
import { SbomScanReportDrawer } from '@/features/sbom/components/scan-report-drawer';
import { isSbomFileCompleted, useSbomFile, useSbomProject } from '@/relations/sbom';
import { type ScanDetailsParams, type ScanDetailsSearch } from '@/features/sbom/utils/list-params';

import { SbomAiBomList } from './ai-bom/ai-bom-list';
import { SbomScanPageSkeleton } from './page-skeleton';
import { SbomTab } from './sbom-tab';
import { SbomScanHeader } from './scan-header';
import { SbomScanStatusPanel } from './scan-status-panel';
import { useScanParams } from './use-scan-params';

/** Props for the `SbomScanDetailsPage` component. */
interface SbomScanDetailsPageProps {
  /** The SBOM project the scan is of. */
  projectId: string;
  /** The scan. */
  fileId: string;
  /** What the address holds, which is the whole of what the page is narrowed to. */
  search: ScanDetailsSearch;
  /** Called with the address after a change; the host replaces its own with it. */
  onSearchChange: (next: ScanDetailsSearch) => void;
}

/**
 * The completed scan's SBOM and AI-BOM tabs. An outdated file has no tabs and
 * shows the SBOM alone.
 */
function ScanContents({
  file,
  packageName,
  summary,
  params,
  onChange,
}: Readonly<{
  file: SbomFile;
  packageName: string;
  summary?: SbomScanSummary;
  params: ScanDetailsParams;
  onChange: (change: ScanDetailsChange) => void;
}>) {
  const expansion = useTreeExpansion(file.id);

  const sbom = (
    <SbomTab
      file={file}
      packageName={packageName}
      summary={summary}
      params={params}
      expansion={expansion}
      onChange={onChange}
    />
  );

  if (file.isOutdated) {
    return sbom;
  }

  /* Each tab answers a click even while it is the active one, which clears its filters as irene does. */
  return (
    <AkTabs value={params.tab} activationMode="manual" className="mt-3.5 gap-0">
      <AkTabsList>
        <AkTabsTrigger
          value="sbom"
          onClick={() => onChange(bomTabChange('sbom'))}
          data-test-sbom-scan-tab="sbom"
        >
          {akMT('sbomModule.sbomComponents')}
        </AkTabsTrigger>

        <AkTabsTrigger
          value="aibom"
          onClick={() => onChange(bomTabChange('aibom'))}
          data-test-sbom-scan-tab="aibom"
        >
          {akMT('sbomModule.aiBomComponents')}
        </AkTabsTrigger>
      </AkTabsList>

      <AkTabsContent value={params.tab}>
        {params.tab === 'sbom' ? (
          sbom
        ) : (
          <SbomAiBomList file={file} params={params} onChange={onChange} />
        )}
      </AkTabsContent>
    </AkTabs>
  );
}

/**
 * One scan of an app: its header, then its components once the scan has
 * completed, or the panel that says how far it has got.
 *
 * The view is read from the address and every control writes it back, so a
 * reload or a shared link opens the same view.
 *
 * @param props.projectId - The SBOM project.
 * @param props.fileId - The scan.
 * @param props.search - The address's search.
 * @param props.onSearchChange - Called with the new search after a change.
 */
export function SbomScanDetailsPage({
  projectId,
  fileId,
  search,
  onSearchChange,
}: Readonly<SbomScanDetailsPageProps>) {
  const [isReportOpen, setIsReportOpen] = useState(false);

  const project = useQuery(sbomProjectQuery(projectId));
  const scan = useQuery(sbomFileQuery(fileId));
  const summary = useQuery(sbomScanSummaryQuery(projectId, fileId));
  const { app } = useSbomProject(project.data, { app: true });
  const { file } = useSbomFile(scan.data, { updates: true });

  const params = useScanParams(search, file);

  /* `?tab=complete` on a scan with no reachability would linger in the address, so it is dropped. */
  const hasStaleTab = params?.hasStaleCompleteTab === true;

  useEffect(() => {
    if (hasStaleTab) {
      onSearchChange({ ...search, tab: undefined });
    }
  }, [hasStaleTab, search, onSearchChange]);

  if (!file || !project.data || !params || summary.isPending) {
    return <SbomScanPageSkeleton />;
  }

  const change = (next: ScanDetailsChange) =>
    onSearchChange(changedScanDetailsSearch(params, next));

  return (
    <div className="flex w-full flex-col" data-test-sbom-scan-details-page>
      <div className="pt-3.5 pb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      <div className="py-1.75">
        <SbomScanHeader
          project={project.data}
          app={app}
          file={file}
          onViewReport={() => setIsReportOpen(true)}
        />

        {isSbomFileCompleted(file) ? (
          <ScanContents
            key={file.id}
            file={file}
            packageName={app?.package_name ?? project.data.packageName}
            summary={summary.data}
            params={params}
            onChange={change}
          />
        ) : (
          <SbomScanStatusPanel file={file} />
        )}
      </div>

      <SbomScanReportDrawer
        file={isReportOpen ? file : null}
        onClose={() => setIsReportOpen(false)}
      />
    </div>
  );
}
