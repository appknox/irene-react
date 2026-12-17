import { Fragment, useEffect } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkPopover, AkPopoverContent, AkPopoverTrigger } from '@irene/ui/ak-popover';
import { AkTypography } from '@irene/ui/ak-typography';

import { useRefreshScansAfterUpload } from '@/features/store-release-readiness/hooks/use-refresh-scans-after-upload';
import { useUploadsInFlight } from '@/features/upload-app/hooks/use-uploads-in-flight';
import { useUploadAppStore } from '@/features/upload-app/store';
import { buildUploadRows, countUploadOutcomes } from '@/features/upload-app/utils';

import { UploadRow } from './upload-row';
import { UploadStatusCounts } from './upload-status-counts';
import { UploadStatusTrigger } from './upload-status-trigger';

/**
 * The upload ring in the top bar, and the list of uploads behind it.
 *
 * It appears once the account has an upload to watch, and is hidden otherwise.
 */
export function UploadStatus() {
  const { uploads, shouldOpenUploadList, setShouldOpenUploadList } = useUploadAppStore();

  /* Reads the scan list again when an upload this has been watching reaches analysing. */
  const refreshScansAfterUpload = useRefreshScansAfterUpload();
  const { data: submissionResponse } = useUploadsInFlight(refreshScansAfterUpload);

  const submissions = submissionResponse?.items ?? [];
  const uploadRows = buildUploadRows(submissions, uploads);
  const uploadGroupCounts = countUploadOutcomes(uploadRows);
  const hasUploads = uploadRows.length > 0;

  /*
    Close the popover once there is nothing to show. Without this it would open
    on its own when the next upload arrives, even one made in another tab.
  */
  useEffect(() => {
    if (!hasUploads && shouldOpenUploadList) {
      setShouldOpenUploadList(false);
    }
  }, [hasUploads, shouldOpenUploadList, setShouldOpenUploadList]);

  return (
    <Fragment>
      {hasUploads ? (
        <div className="flex items-center gap-2.5">
          <span className="h-7.5 border-l border-border-strong" aria-hidden />

          <AkPopover open={shouldOpenUploadList} onOpenChange={setShouldOpenUploadList}>
            <AkPopoverTrigger asChild>
              <button
                type="button"
                className="flex cursor-pointer items-center"
                title={akMT('uploadStatus')}
                aria-label={akMT('uploadStatus')}
                data-test-upload-status-trigger
              >
                <UploadStatusTrigger counts={uploadGroupCounts} />
              </button>
            </AkPopoverTrigger>

            <AkPopoverContent
              arrow
              align="center"
              className="w-107 border-neutral-100 p-0 shadow-9"
              data-test-upload-status-popover
            >
              <div className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-1">
                  <AkIcon name="material-symbols:show-chart" className="size-3.5" />

                  <AkTypography variant="subtitle1">{akMT('uploadStatus')}</AkTypography>
                </div>

                <UploadStatusCounts counts={uploadGroupCounts} />
              </div>

              <AkDivider color="light" />

              <div
                className="
                  flex max-h-[70vh] flex-col gap-3.5 overflow-y-auto p-3.5 scrollbar-gutter-stable
                "
              >
                {uploadRows.map((row) => (
                  <UploadRow key={row.key} row={row} />
                ))}
              </div>
            </AkPopoverContent>
          </AkPopover>
        </div>
      ) : null}
    </Fragment>
  );
}
