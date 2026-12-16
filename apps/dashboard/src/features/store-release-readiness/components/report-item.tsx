import { useMutation } from '@tanstack/react-query';

import {
  StoreReleaseReadinessService,
  type StoreReleaseReadinessReport,
} from '@irene/api/services/store-release-readiness';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import GenerateReport from '@irene/ui/svgs/generate-report.svg?react';
import PdfReport from '@irene/ui/svgs/pdf-report.svg?react';

import { useGenerateReportMutation } from '@/features/store-release-readiness/queries/store-release-readiness';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

const REPORT_STATUS = ENUMS.STORE_RELEASE_REPORT_STATUS;

/**
 * What a file's report offers: building its PDF, or downloading the one built.
 *
 * It is free of any drawer, so another screen can show a report in its own
 * container.
 *
 * @param props.fileId - The file the report belongs to; it is read again once a build is accepted.
 * @param props.report - The report, or nothing before it has been read.
 * @param props.loading - Shows a spinner in place of the report while it is first read.
 */
export function ReportItem({
  fileId,
  report,
  loading = false,
}: Readonly<{
  fileId: number | string;
  report: StoreReleaseReadinessReport | undefined;
  loading?: boolean;
}>) {
  const generate = useGenerateReportMutation(fileId);

  const download = useMutation({
    mutationFn: (reportId: number) => StoreReleaseReadinessService.getReportDownloadUrl(reportId),
    onSuccess: ({ url }) => window.open(url, '_blank', 'noopener'),
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const { copy } = useCopyToClipboard({ successMessage: akMT('passwordCopied') });

  if (loading) {
    return (
      <div
        className="flex items-center justify-center p-4"
        data-test-store-release-readiness-report-loader
      >
        <AkSpinner className="size-4.5" />
      </div>
    );
  }

  const isGenerating =
    report?.pdfStatus === REPORT_STATUS.STARTED || report?.pdfStatus === REPORT_STATUS.IN_PROGRESS;

  const isGenerated = report?.pdfStatus === REPORT_STATUS.COMPLETED;

  /*
    `isGenerating` implies `!isGenerated`, so `!isGenerated` alone decides this
    unless a refresh is available; the first condition is kept as the source has it.
  */
  const showGenerate = report?.refreshAvailable || isGenerating || !isGenerated;

  return (
    <div className="flex flex-col gap-3.5 px-5.25 pt-5.25 pb-3.5">
      {report && showGenerate && (
        <div
          className="
            flex w-full flex-col items-start gap-3.5 rounded-xs border border-border p-5.25
          "
        >
          <GenerateReport aria-hidden />

          <AkTypography data-test-store-release-readiness-report-generate-description>
            {akMT('storeReleaseReadiness.generateReportDescription')}
          </AkTypography>

          <AkButton
            loading={isGenerating}
            disabled={generate.isPending}
            onClick={() =>
              generate.mutate(report.id, {
                onError: (error) =>
                  akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
              })
            }
            data-test-store-release-readiness-report-generate-button
          >
            {isGenerating ? akMT('reportModule.generating') : akMT('generateReport')}
          </AkButton>
        </div>
      )}

      {report && isGenerated && (
        <div className="flex w-full items-center">
          <PdfReport aria-hidden className="mr-1.75 shrink-0" />

          <div className="flex min-w-0 flex-auto flex-col gap-1 pl-1.75">
            <AkTypography variant="subtitle1">
              {akMT('storeReleaseReadiness.downloadPdfPrimaryText')}
            </AkTypography>

            <div className="flex items-center gap-1">
              <AkTypography>
                {akMT('reportPasswordDetail', { password: report.reportPassword || '' })}
              </AkTypography>

              {report.reportPassword && (
                <AkIconButton
                  size="small"
                  aria-label={akMT('copyPassword')}
                  onClick={() => copy(report.reportPassword)}
                  data-test-store-release-readiness-report-copy-button
                >
                  <AkIcon name="material-symbols:content-copy-outline" className="text-primary" />
                </AkIconButton>
              )}
            </div>
          </div>

          <AkIconButton
            aria-label={akMT('download')}
            disabled={download.isPending}
            className="ml-1.75"
            onClick={() => download.mutate(report.id)}
            data-test-store-release-readiness-report-download-button
          >
            <AkIcon name="material-symbols:download" />
          </AkIconButton>
        </div>
      )}
    </div>
  );
}
