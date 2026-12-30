import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { SBOM_REPORT_STATUS } from '@irene/api/services/sbom';
import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import JsonReport from '@irene/ui/svgs/json-report.svg?react';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import PdfReport from '@irene/ui/svgs/pdf-report.svg?react';
import { useWebsocketSignal } from '@irene/websocket';

import { sbomAiSummaryQuery, sbomFileReportsQuery, sbomKeys } from '@/features/sbom/queries/sbom';
import { hasAiBomComponents, latestReport } from '@/relations/sbom';

import { SbomReportItem } from './report-item';
import type { SbomReportDetails } from './report-details';

/** Says why the server refused, except for a rate limit, which its countdown tells. */
const sayRefused = unlessRateLimited((error: unknown) =>
  akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
);

/**
 * The reports of one scan: the SBOM PDF, the AI-BOM PDF when the scan has AI
 * components, and the CycloneDX JSON. Mounted by the scan drawers, and by the
 * file page's report drawer once it is migrated.
 *
 * A report the websocket says changed is read again, so a row turns from
 * generating to downloadable without a reload.
 *
 * @param props.fileId - The SBOM scan whose reports are listed.
 */
export function SbomReportList({ fileId }: Readonly<{ fileId: string }>) {
  const queryClient = useQueryClient();
  const reports = useQuery({ ...sbomFileReportsQuery(fileId), refetchOnMount: 'always' });
  const aiSummary = useQuery({ ...sbomAiSummaryQuery(fileId), refetchOnMount: 'always' });

  useWebsocketSignal('SbomReportCounter', () =>
    queryClient.invalidateQueries({ queryKey: sbomKeys.fileReports(fileId) })
  );

  useEffect(() => {
    if (reports.isError) {
      sayRefused(reports.error);
    }
  }, [reports.isError, reports.error]);

  if (reports.isPending) {
    return (
      <div className="flex items-center justify-center p-3.5" data-test-sbom-report-list-loader>
        <AkSpinner className="size-4.5" />
      </div>
    );
  }

  const items = reports.data?.items ?? [];

  /* Reports that could not be read are not a scan without any. */
  const isRefused = reports.isLoadingError;

  // The count is the server's total, so a drawer opened on an empty scan shows the empty state.
  if ((reports.data?.count ?? 0) === 0) {
    return (
      <div className="flex h-100 flex-col items-center justify-center gap-4.5 px-8.75">
        <NoResult data-test-sbom-report-list-empty-svg />

        <div className="mt-3.5 flex flex-col items-center gap-1.75">
          <AkTypography variant="h5" data-test-sbom-report-list-empty-title>
            {isRefused
              ? akMT('errorCouldNotLoadData')
              : akMT('sbomModule.scanReportEmptyText.title')}
          </AkTypography>

          {!isRefused && (
            <AkTypography
              color="textSecondary"
              align="center"
              data-test-sbom-report-list-empty-description
            >
              {akMT('sbomModule.scanReportEmptyText.description')}
            </AkTypography>
          )}
        </div>
      </div>
    );
  }

  const sbom = latestReport(items, 'sbom');
  const aiBom = latestReport(items, 'ai_bom');

  const rows: SbomReportDetails[] = [
    {
      type: 'pdf',
      primaryText: akMT('sbomModule.sbomDownloadPdfPrimaryText'),
      secondaryText: akMT('reportPasswordDetail', { password: sbom?.reportPassword ?? '' }),
      copyText: sbom?.reportPassword,
      Icon: PdfReport,
      status: sbom?.pdfStatus,
      report: sbom,
    },
  ];

  if (hasAiBomComponents(aiSummary.data)) {
    rows.push({
      type: 'pdf',
      primaryText: akMT('sbomModule.aiBomDownloadPdfPrimaryText'),
      secondaryText: akMT('reportPasswordDetail', { password: aiBom?.reportPassword ?? '' }),
      copyText: aiBom?.reportPassword,
      Icon: PdfReport,
      status: aiBom?.pdfStatus,
      report: aiBom,
    });
  }

  rows.push({
    type: 'cyclonedx_json_file',
    primaryText: akMT('sbomModule.sbomDownloadJsonPrimaryText'),
    secondaryText: akMT('sbomModule.sbomDownloadJsonSecondaryText'),
    Icon: JsonReport,
    // The JSON is served whenever the SBOM record exists, so its row never waits on the PDF's status.
    status: SBOM_REPORT_STATUS.COMPLETED,
    report: sbom,
  });

  return (
    <ul className="py-1.75" data-test-sbom-report-list>
      {rows.map((details) => (
        <SbomReportItem key={details.primaryText} fileId={fileId} details={details} />
      ))}
    </ul>
  );
}
