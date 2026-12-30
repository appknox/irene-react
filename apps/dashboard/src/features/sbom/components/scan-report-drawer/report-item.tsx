import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import GenerateReport from '@irene/ui/svgs/generate-report.svg?react';

import { useDownloadSbomReport, useGenerateSbomReport } from '@/features/sbom/queries/sbom';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { canGenerateReport, isReportGenerating } from '@/relations/sbom';

import type { SbomReportDetails } from './report-details';

/** Says why the server refused, except for a rate limit, which its countdown tells. */
const sayRefused = unlessRateLimited((error: unknown) =>
  akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
);

/**
 * One report of a scan: generate it, watch it build, or copy its password and
 * download it.
 *
 * The controls act on the row's record and answer a missing one with "please try
 * again" rather than hiding the control.
 *
 * @param props.fileId - The scan the report is of.
 * @param props.details - The row to draw.
 */
export function SbomReportItem({
  fileId,
  details,
}: Readonly<{ fileId: string; details: SbomReportDetails }>) {
  const { type, primaryText, secondaryText, Icon, copyText, status, report } = details;

  const generate = useGenerateSbomReport(fileId);
  const download = useDownloadSbomReport();

  const { copy } = useCopyToClipboard({
    successMessage: null,
    onCopied: () => akNotify.info(akMT('passwordCopied')),
  });

  const handleGenerate = () => {
    if (!report) {
      akNotify.error(akMT('pleaseTryAgain'));

      return;
    }

    generate.mutate({ reportId: report.id, type }, { onError: sayRefused });
  };

  const handleDownload = () => {
    if (!report) {
      akNotify.error(akMT('pleaseTryAgain'));

      return;
    }

    download.mutate(
      { reportId: report.id, type },
      {
        onSuccess: (data) => window.open(data.url, '_blank'),
        onError: sayRefused,
      }
    );
  };

  if (canGenerateReport(status)) {
    return (
      <li
        className="box-border flex w-full items-center border-b border-border px-5.25 py-1.75"
        data-test-sbom-report-item
      >
        <div className="flex w-full flex-col gap-3.5">
          <AkTypography variant="subtitle1" data-test-sbom-report-generate-title>
            {primaryText}
          </AkTypography>

          <div className="mb-3.5 flex w-full flex-col gap-3.5 rounded-xs border border-border p-5.25">
            <GenerateReport data-test-sbom-report-generate-svg />

            <AkTypography data-test-sbom-report-generate-description>
              {akMT('sbomModule.generateReportDescription')}
            </AkTypography>

            <AkButton
              loading={generate.isPending}
              onClick={handleGenerate}
              data-test-sbom-report-generate-btn
            >
              {akMT('generateReport')}
            </AkButton>
          </div>
        </div>
      </li>
    );
  }

  const generating = isReportGenerating(status);

  return (
    <li
      className="box-border flex w-full items-center border-b border-border px-5.25 py-1.75"
      data-test-sbom-report-item
    >
      <Icon className="mr-1.75 shrink-0" data-test-sbom-report-icon />

      <div className="flex w-full flex-col gap-1 pl-1.75">
        <AkTypography variant="subtitle1" data-test-sbom-report-primary-text>
          {primaryText}
        </AkTypography>

        {generating ? (
          <AkTypography color="textSecondary" data-test-sbom-report-generating-text>
            {akMT('generating')}...
          </AkTypography>
        ) : (
          <div className="flex items-center gap-1">
            <AkTypography data-test-sbom-report-secondary-text>{secondaryText}</AkTypography>

            {copyText && (
              <AkIconButton
                size="small"
                aria-label={akMT('copy')}
                onClick={() => copy(copyText)}
                data-test-sbom-report-copy-btn
              >
                <AkIcon name="material-symbols:content-copy-outline" className="text-primary" />
              </AkIconButton>
            )}
          </div>
        )}
      </div>

      <div className="ml-1.75 inline-flex shrink-0 items-center">
        {generating ? (
          <AkSpinner className="size-4.5" data-test-sbom-report-generating-loader />
        ) : (
          <AkIconButton
            aria-label={akMT('download')}
            disabled={download.isPending}
            onClick={handleDownload}
            data-test-sbom-report-download-btn
          >
            <AkIcon name="material-symbols:download" />
          </AkIconButton>
        )}
      </div>
    </li>
  );
}
