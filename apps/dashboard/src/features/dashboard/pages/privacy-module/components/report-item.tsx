import { useMutation, useQueryClient } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { PrivacyService } from '@irene/api/services/privacy';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import GenerateReportIllustration from '@irene/ui/svgs/generate-report.svg?react';
import PdfReportIllustration from '@irene/ui/svgs/pdf-report.svg?react';
import type { ApiPrivacyReport } from '@irene/api/services/privacy';

import { privacyKeys } from '@/queries/privacy';

import { isReportBuilding, isReportBuilt } from './report-helpers';

interface ReportItemProps {
  fileId: number;
  report?: ApiPrivacyReport;
  isPending: boolean;
  isHeldByPii: boolean;
  isPiiUnknown: boolean;
}

/**
 * The report for one app: built on request, then downloaded.
 *
 * Building is the server's work, so the button reports the state the report is
 * in rather than how long the request took. While personal-data detection is
 * still running the server refuses to build, so the button says why instead of
 * failing on a press.
 *
 * @param props.fileId - The file the report covers.
 * @param props.report - The report as the server last described it.
 * @param props.isPending - Whether the report is still being read.
 * @param props.isHeldByPii - Whether personal-data detection is still running.
 * @param props.isPiiUnknown - Whether that is not yet known.
 */
export function ReportItem({
  fileId,
  report,
  isPending,
  isHeldByPii,
  isPiiUnknown,
}: Readonly<ReportItemProps>) {
  const queryClient = useQueryClient();

  const generate = useMutation({
    mutationFn: () => PrivacyService.generatePrivacyReport(report?.id ?? ''),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: privacyKeys.fileReport(fileId) }),
    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  const download = useMutation({
    mutationFn: () => PrivacyService.getPrivacyReportDownloadUrl(report?.id ?? ''),
    onSuccess: ({ url }) => window.open(url, '_blank', 'noopener,noreferrer'),
    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(report?.report_password ?? '');
      akNotify.info(akMT('passwordCopied'));
    } catch {
      akNotify.error(akMT('pleaseTryAgain'));
    }
  };

  if (isPending) {
    return (
      <div className="flex items-center justify-center p-4" data-test-privacy-report-loader>
        <AkSpinner className="size-4.5" />
      </div>
    );
  }

  const isBuilding = isReportBuilding(report);
  const isBuilt = isReportBuilt(report);
  const isGenerating = generate.isPending || isBuilding;

  return (
    <div className="flex flex-col gap-3.5 px-5.25 pt-5.25 pb-3.5" data-test-privacy-report-item>
      {(report?.refresh_available || isBuilding || !isBuilt) && (
        <div className="flex flex-col items-start gap-3.5 rounded-xs border border-border p-5.25">
          <GenerateReportIllustration data-test-privacy-report-generate-illustration />

          <AkTypography data-test-privacy-report-generate-description>
            <AkMessageTranslate id="privacyModule.generateReportDescription" />
          </AkTypography>

          {isPiiUnknown ? (
            <AkSkeleton
              variant="rounded"
              className="h-9 w-35"
              data-test-privacy-report-generate-skeleton
            />
          ) : (
            <AkTooltip
              title={akMT('privacyModule.reportDisabledInProgress')}
              disabled={!isHeldByPii}
              side="bottom"
              arrow
              className="max-w-65"
            >
              <AkButton
                onClick={() => generate.mutate()}
                loading={isGenerating}
                disabled={isGenerating || isHeldByPii}
                data-test-privacy-report-generate-button
              >
                {isGenerating ? `${akMT('generating')}...` : akMT('generateReport')}
              </AkButton>
            </AkTooltip>
          )}
        </div>
      )}

      {isBuilt && (
        <div className="flex items-center">
          {/* The mark is held 7px off the text, which is then held 7px off it again. */}
          <PdfReportIllustration className="mr-1.75 shrink-0" data-test-privacy-report-icon />

          <div className="flex min-w-0 flex-auto flex-col gap-1 pl-1.75">
            <AkTypography variant="subtitle1" data-test-privacy-report-primary-text>
              {akMT('privacyModule.downloadPdfPrimaryText')}
            </AkTypography>

            <div className="flex items-center gap-1">
              <AkTypography data-test-privacy-report-secondary-text>
                {akMT('reportPasswordDetail', { password: report?.report_password ?? '' })}
              </AkTypography>

              {report?.report_password && (
                <AkIconButton
                  size="small"
                  onClick={copyPassword}
                  aria-label={String(akMT('copyPassword'))}
                  data-test-privacy-report-copy-button
                >
                  <AkIcon name="material-symbols:content-copy-outline" className="text-primary" />
                </AkIconButton>
              )}
            </div>
          </div>

          <AkIconButton
            onClick={() => download.mutate()}
            disabled={download.isPending}
            aria-label={String(akMT('downloadReport'))}
            className="ml-1.75"
            data-test-privacy-report-download-button
          >
            <AkIcon name="material-symbols:download" />
          </AkIconButton>
        </div>
      )}
    </div>
  );
}
