import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

import { ScanWindowSkeleton } from './scan-window-skeleton';

interface SettingsSkeletonProps {
  showsScanWindow?: boolean;
}

/**
 * Every section of the tab, while the project they are stored against is read.
 *
 * Drawn so the heading is never left standing over an empty frame, and so the
 * sections all appear at once rather than one at a time.
 *
 * @param props.showsScanWindow - Whether the scan window stands between the toggle and the devices.
 */
export function SettingsSkeleton({ showsScanWindow }: Readonly<SettingsSkeletonProps>) {
  return (
    <div className="flex w-full flex-col" data-test-dast-automation-skeleton>
      <AkTypography tag="h4" variant="h5" fontWeight="bold" className="pb-3.5">
        {akMT('configuration')}
      </AkTypography>

      <div className="mb-5.25 flex w-full items-center justify-between">
        <div className="flex w-9/12 flex-col gap-1.75">
          <AkSkeleton width="160px" height="14px" />

          <AkSkeleton width="420px" height="14px" />
        </div>

        <AkSkeleton
          variant="rectangular"
          width="34px"
          height="17px"
          className="m-1.5 rounded-full"
        />
      </div>

      {showsScanWindow && (
        <Fragment>
          <AkDivider color="dark" />

          <div className="w-full py-5.25">
            <ScanWindowSkeleton />
          </div>
        </Fragment>
      )}

      <AkDivider color="dark" />

      <div className="w-9/12 py-5.25">
        <AkSkeleton variant="rectangular" width="345px" height="32px" />
      </div>

      <AkDivider color="dark" />

      <div className="w-9/12 py-5.25">
        <AkSkeleton variant="rectangular" width="100%" height="140px" />
      </div>
    </div>
  );
}
