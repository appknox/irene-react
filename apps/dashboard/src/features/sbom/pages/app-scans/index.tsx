import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import type { SbomFile } from '@irene/api/services/sbom';

import { SbomAppLogo } from '@/features/sbom/components/app-logo';
import { SbomAppPlatform } from '@/features/sbom/components/app-platform';
import { SbomScanReportDrawer } from '@/features/sbom/components/scan-report-drawer';
import { SbomSummaryHeader } from '@/features/sbom/components/summary-header';
import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { sbomProjectFilesQuery, sbomProjectQuery } from '@/features/sbom/queries/sbom';
import { SBOM_PAGE_SIZES } from '@/features/sbom/utils/list-params';
import { useSbomProject } from '@/relations/sbom';

import { SbomAppScansTable } from './scans-table';

/** What the list of scans is paged to. */
interface SbomAppScansParams {
  limit: number;
  offset: number;
}

/** Props for the `SbomAppScansPage` component. */
interface SbomAppScansPageProps {
  /** The SBOM project whose scans are listed. */
  projectId: string;
  /** The page the list is on, as the host keeps it. */
  params: SbomAppScansParams;
  /** Called with the page the user moved to; the host writes it to its address. */
  onParamsChange: (next: SbomAppScansParams) => void;
}

/**
 * The past SBOM analyses of one app: its name and platform, and a table of its
 * scans with their versions, completion dates and statuses.
 *
 * A row opens the scan's details; "view report" opens the scan's reports in a
 * drawer once the scan has completed. Changing the page size returns to the
 * first page.
 *
 * @param props.projectId - The SBOM project.
 * @param props.params - The list's limit and offset.
 * @param props.onParamsChange - Called with the params after a page change.
 */
export function SbomAppScansPage({
  projectId,
  params,
  onParamsChange,
}: Readonly<SbomAppScansPageProps>) {
  const navigation = useSbomNavigation();

  /* The scan whose report is open. */
  const [reportFor, setReportFor] = useState<SbomFile | null>(null);

  const sbomProject = useQuery(sbomProjectQuery(projectId));
  const { app } = useSbomProject(sbomProject.data, { app: true });
  const files = useQuery(sbomProjectFilesQuery(projectId, params));

  useEffect(() => {
    if (files.error) {
      akNotify.error(getApiErrorMessage(files.error) ?? akMT('pleaseTryAgain'));
    }
  }, [files.error]);

  /* One handler for both: the bar reports the page it wants, however the reader asked for it. */
  const openPage = ({ limit, offset }: SbomAppScansParams) => onParamsChange({ limit, offset });

  const total = files.data?.count ?? 0;

  /* Drawn while the first answer and every later page is read, as the list is replaced. */
  const isLoading = files.isPending || files.isPlaceholderData;

  return (
    <div className="flex w-full flex-col" data-test-sbom-app-scans-page>
      <div className="pt-3.5 pb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      <div className="py-1.75">
        <div className="mb-5.25 flex flex-col gap-1">
          <AkTypography variant="h5" tag="h1" data-test-sbom-app-scans-title>
            {akMT('sbomModule.pastSbomAnalyses')}
          </AkTypography>

          <AkTypography variant="body2" color="textSecondary" data-test-sbom-app-scans-description>
            {akMT('sbomModule.pastSbomAnalysesDescription', {
              projectName: app?.last_file?.name ?? '',
            })}
          </AkTypography>
        </div>

        <SbomSummaryHeader
          summary={
            <div className="flex items-center gap-2.75">
              <SbomAppLogo project={sbomProject.data} lastFile={app?.last_file} />

              <AkTypography variant="h6" data-test-sbom-app-scans-package-name>
                {app?.package_name ?? sbomProject.data?.packageName}
              </AkTypography>

              <SbomAppPlatform platform={sbomProject.data?.platform ?? app?.platform} />
            </div>
          }
        />

        <div className="my-5.25">
          <SbomAppScansTable
            files={files.data?.items ?? []}
            isPending={isLoading}
            onViewReport={setReportFor}
            onOpenScan={(file) =>
              navigation.open({ page: 'scanDetails', projectId, fileId: file.id })
            }
          />

          {!isLoading && total > 0 && (
            <AkPagination
              totalItems={total}
              limit={params.limit}
              offset={params.offset}
              itemPerPageOptions={SBOM_PAGE_SIZES}
              onPageChange={openPage}
              onItemPerPageChange={({ limit }) => onParamsChange({ limit, offset: 0 })}
              tableItemLabel={akMT('scans')}
              perPageLabel={akMT('recordPerPage')}
            />
          )}
        </div>
      </div>

      <SbomScanReportDrawer file={reportFor} onClose={() => setReportFor(null)} />
    </div>
  );
}
