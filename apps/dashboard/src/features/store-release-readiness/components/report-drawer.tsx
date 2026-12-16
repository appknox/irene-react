import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { ReportItem } from '@/features/store-release-readiness/components/report-item';
import { fileReportOptions } from '@/features/store-release-readiness/queries/store-release-readiness';

/**
 * The panel a scan's report is downloaded from.
 *
 * The report is read once the panel is opened, not before, and is not polled:
 * a report still being built stays so until the panel is opened again.
 *
 * @param props.fileId - The file whose report is shown.
 * @param props.open - Whether the panel is open.
 * @param props.onOpenChange - Called with the next open state when the panel asks to close.
 */
export function ReportDrawer({
  fileId,
  open,
  onOpenChange,
}: Readonly<{
  fileId: number | string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}>) {
  const report = useQuery({ ...fileReportOptions(fileId), enabled: open });

  useEffect(() => {
    if (report.error) {
      akNotify.error(getApiErrorMessage(report.error) ?? akMT('pleaseTryAgain'));
    }
  }, [report.error]);

  return (
    <AkDrawer open={open} onOpenChange={onOpenChange}>
      <AkDrawerContent
        aria-describedby={undefined}
        className="w-105"
        data-test-store-release-readiness-report-drawer
      >
        <AkDrawerHeader title={akMT('downloadReport')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          <AkTypography className="px-5.25 py-3.5">
            {akMT('storeReleaseReadiness.downloadReportDescription')}
          </AkTypography>

          <AkDivider color="dark" />

          <ReportItem fileId={fileId} report={report.data} loading={report.isLoading} />
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
