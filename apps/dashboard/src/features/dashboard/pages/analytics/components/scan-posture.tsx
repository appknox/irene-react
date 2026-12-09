import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiScanCount } from '@irene/api/services/analytics';
import type { IconName } from '@irene/ui/icons/sets';

import { AnalyticsEmpty } from './analytics-empty';
import { ScanPostureSkeleton } from './analytics-skeletons';

interface ScanPostureProps {
  scanCount?: ApiScanCount;
  isPending: boolean;
}

interface StatTileProps {
  label: string;
  value: number;
  icon: IconName;
  sub?: string;
  className?: string;
  children?: ReactNode;
}

/** How large a share one count is of the total, as a whole percent. */
const getSharePercent = (part: number, total: number) =>
  total > 0 ? Math.round((part / total) * 100) : 0;

/**
 * One figure, named and iconed.
 *
 * @param props.label - What the figure counts.
 * @param props.value - The count itself.
 * @param props.icon - The mark beside the label.
 * @param props.sub - What the figure is called elsewhere in the product.
 * @param props.className - Where the tile sits in the row.
 * @param props.children - A breakdown below the figure, for a tile that has one.
 */
function StatTile({ label, value, icon, sub, className, children }: Readonly<StatTileProps>) {
  return (
    <li
      className={cn(
        `
          flex min-w-0 list-none flex-col justify-start rounded-sm border border-border
          bg-background px-5 py-4 shadow-3
        `,
        className
      )}
      data-test-stat-tile
    >
      <div className="flex items-center justify-between gap-2">
        <AkTypography variant="body1" fontWeight="medium" color="textSecondary">
          {label}
        </AkTypography>

        {/* The mark sits on a tile of its own, so it reads as a label rather than as a control. */}
        <span
          className="
            flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100
            text-neutral-800
          "
        >
          <AkIcon name={icon} className="size-4.5" />
        </span>
      </div>

      <AkTypography
        variant="h2"
        className="tabular-nums"
        fontWeight="bold"
        data-test-stat-tile-value
      >
        {value.toLocaleString()}
      </AkTypography>

      {sub && (
        <AkTypography variant="body1" color="textSecondary" className="leading-5">
          {sub}
        </AkTypography>
      )}

      {children && <div className="pt-4">{children}</div>}
    </li>
  );
}

/**
 * How the scanning divides between the two platforms.
 *
 * Two values against one whole, so they are drawn along a single bar rather
 * than as a ring: the lengths are compared directly and the tile keeps its
 * height for the total above it.
 *
 * @param props.androidCount - How many were Android.
 * @param props.iosCount - How many were iOS.
 * @param props.total - What the two divide.
 */
function PlatformSplit({
  androidCount,
  iosCount,
  total,
}: Readonly<{ androidCount: number; iosCount: number; total: number }>) {
  const androidShare = getSharePercent(androidCount, total);
  const iosShare = 100 - androidShare;

  return (
    <div className="flex flex-col gap-2">
      <div
        className="flex h-2 overflow-hidden rounded-full bg-divider"
        role="img"
        aria-label={akMT('analyticsModule.platformSplit')}
        data-test-platform-split
      >
        <div className="bg-chart-a" style={{ width: `${androidShare}%` }} />

        <div className="flex-1 bg-chart-b" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-chart-a" />

          <AkTypography tag="span" variant="body2">
            {akMT('android')}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {androidCount.toLocaleString()} · {androidShare}%
          </AkTypography>
        </span>

        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-chart-b" />

          <AkTypography tag="span" variant="body2">
            {akMT('ios')}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {iosCount.toLocaleString()} · {iosShare}%
          </AkTypography>
        </span>
      </div>
    </div>
  );
}

/**
 * The headline: everything scanned, how it divides, and what scans found it.
 *
 * One tile per figure in a single row, the total twice as wide because the
 * platform split is read inside it. The four scan types are counted over files
 * the server excludes offensive-security submissions from, while the total
 * counts every file in every active project, so they are not drawn against it.
 *
 * @param props.scanCount - The counts, absent until they arrive.
 * @param props.isPending - Whether the counts are still being read.
 */
export function ScanPosture({ scanCount, isPending }: Readonly<ScanPostureProps>) {
  const total = scanCount?.total_scan_count ?? 0;
  const androidCount = scanCount?.total_android_scan_count ?? 0;
  const iosCount = scanCount?.total_ios_scan_count ?? 0;

  const scanTypes: Array<{
    id: string;
    label: string;
    sub: string;
    icon: IconName;
    count: number;
  }> = [
    {
      id: 'static',
      label: akMT('static'),
      sub: akMT('analyticsModule.sast'),
      icon: 'lucide:file-code-corner',
      count: scanCount?.static_scan_count ?? 0,
    },
    {
      id: 'dynamic',
      label: akMT('dynamic'),
      sub: akMT('analyticsModule.dast'),
      icon: 'lucide:radar',
      count: scanCount?.dynamic_scan_count ?? 0,
    },
    {
      id: 'api',
      label: akMT('api'),
      sub: akMT('analyticsModule.apiSecurity'),
      icon: 'lucide:webhook',
      count: scanCount?.api_scan_count ?? 0,
    },
    {
      id: 'manual',
      label: akMT('manual'),
      sub: akMT('analyticsModule.manualScan'),
      icon: 'lucide:user-search',
      count: scanCount?.manual_scan_count ?? 0,
    },
  ];

  if (isPending) {
    return <ScanPostureSkeleton />;
  }

  if (total === 0) {
    return (
      <section
        className="rounded-sm border border-border bg-background shadow-3"
        data-test-scan-posture
      >
        <AnalyticsEmpty message={akMT('analyticsModule.nothingScannedYet')} />
      </section>
    );
  }

  return (
    <ul
      className="m-0 grid grid-cols-2 gap-4 p-0 lg:grid-cols-6"
      aria-label={akMT('analyticsModule.scanTotals')}
      data-test-scan-posture
    >
      <StatTile
        label={akMT('analyticsModule.totalScans')}
        value={total}
        icon="lucide:scan-search"
        className="col-span-2"
      >
        <PlatformSplit androidCount={androidCount} iosCount={iosCount} total={total} />
      </StatTile>

      {scanTypes.map((scanType) => (
        <StatTile
          key={scanType.id}
          label={scanType.label}
          value={scanType.count}
          sub={scanType.sub}
          icon={scanType.icon}
        />
      ))}
    </ul>
  );
}
