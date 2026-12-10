import dayjs from 'dayjs';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

import { AppPlatformIcon } from '@/components/app-platform-icon';


import { UnreadMark } from './unread-mark';

/** How a scan's state reads, and which colour carries it. */
const ANALYSIS_STATES: Record<number, { label: string; color: 'warn' | 'success' | 'error' }> = {
  [ENUMS.PM_STATUS.IN_PROGRESS]: { label: akMT('chipStatus.inProgress'), color: 'warn' },
  [ENUMS.PM_STATUS.COMPLETED]: { label: akMT('chipStatus.completed'), color: 'success' },
  [ENUMS.PM_STATUS.FAILED]: { label: akMT('chipStatus.failed'), color: 'error' },
};

/**
 * Where a scan has got to.
 *
 * A state this build has no name for reads as in progress, which is what the
 * server means by every state before it has finished one way or the other.
 *
 * @param props.status - The analysis state, as the API numbers it.
 */
export function AnalysisStatusChip({ status }: Readonly<{ status: number }>) {
  const state = ANALYSIS_STATES[status] ?? ANALYSIS_STATES[ENUMS.PM_STATUS.IN_PROGRESS];

  return (
    <AkChip
      variant="semi-filled"
      size="small"
      color={state.color}
      label={state.label}
      data-test-privacy-scan-status
    />
  );
}

/**
 * The app a row is about: its icon, the build's name, and the package it came from.
 *
 * The name and package are read from the file and the project, which the list
 * endpoint names by id alone. Either may still be loading, so each stands at its
 * own size until it arrives rather than collapsing the row.
 *
 * @param props.name - The build's name.
 * @param props.packageName - The package the app is published under.
 * @param props.iconUrl - The app's icon.
 * @param props.isPending - Whether the file and project are still being read.
 */
export function ApplicationCell({
  name,
  packageName,
  iconUrl,
  isPending,
}: Readonly<{
  name?: string;
  packageName?: string;
  iconUrl?: string;
  isPending: boolean;
}>) {
  if (isPending) {
    return (
      <div className="flex items-center gap-2.5" data-test-privacy-application-pending>
        <AkSkeleton variant="rounded" className="size-10 shrink-0" />

        <div className="flex flex-col gap-1">
          <AkSkeleton variant="rectangular" className="h-3.5 w-32" />

          <AkSkeleton variant="rectangular" className="h-3.5 w-24" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div
        className={`
          flex size-10 shrink-0 items-center justify-center rounded-xs border border-divider p-1.75
        `}
        data-test-privacy-app-icon
      >
        <img src={iconUrl} alt="" className="max-h-full max-w-full object-contain" />
      </div>

      {/* Held off the icon's width so a long name ellipsises rather than widening the column. */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <AkTypography
          fontWeight="medium"
          noWrap
          className="pr-7"
          title={name}
          data-test-privacy-name
        >
          {name}
        </AkTypography>

        <AkTypography
          color="neutral"
          noWrap
          className="w-full pr-7"
          title={packageName}
          data-test-privacy-package-name
        >
          {packageName}
        </AkTypography>
      </div>
    </div>
  );
}

/**
 * When the app was last scanned, with a mark beside it where the findings have changed since.
 *
 * @param props.scannedOn - When the scan ran, as the API returns it.
 * @param props.isUnread - Whether the findings have changed since the reader last looked.
 */
export function LastScannedCell({
  scannedOn,
  isUnread,
}: Readonly<{ scannedOn: string; isUnread: boolean }>) {
  const scanned = dayjs(scannedOn);

  return (
    <div className="flex items-center gap-1.75">
      <UnreadMark isUnread={isUnread} />

      <AkTypography data-test-privacy-last-scanned-on>
        {scanned.isValid() ? scanned.format('DD MMM YYYY') : ''}
      </AkTypography>
    </div>
  );
}

/**
 * The platform an app was built for.
 *
 * @param props.platform - The platform, as the API numbers it, absent while the project loads.
 */
export function PlatformCell({ platform }: Readonly<{ platform?: number }>) {
  if (platform === undefined) {
    return <AkSkeleton variant="circular" className="mx-auto size-5.25" />;
  }

  return <AppPlatformIcon platform={platform} />;
}
