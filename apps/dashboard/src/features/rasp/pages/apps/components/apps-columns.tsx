import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';

import type {
  RaspAppListItem,
  RaspAppPolicy,
  RaspAppProductionStatus,
} from '@irene/api/services/rasp';

import { Sparkline } from '@/components/sparkline';
import { RaspStatusChip, type RaspStatus } from '@/features/rasp/components/rasp-status-chip';
import { raspAppDisplayName, totalRaspDetections } from '@/features/rasp/utils/app-list';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

import { AppIcon, NoValue, PlatformCell } from './apps-cells';

/** What each standing of a production build means. */
const PRODUCTION_STATUS: Record<RaspAppProductionStatus, RaspStatus> = {
  protected: 'ok',
  protected_with_warnings: 'warned',
  license_expired: 'blocked',
};

/** The trend line's size, which its placeholder shares. */
const TREND = { width: 56, height: 24 };

/** A placeholder bar that differs in length from row to row, as real values do. */
const barOf = (widths: string[]) => (row: number) => (
  <AkSkeleton className="h-4" width={widths[row % widths.length]} />
);

/** The policy's version, with the share it has reached while it is rolling out. */
const policyLabel = ({ version, rolloutPercent }: RaspAppPolicy) =>
  rolloutPercent < 100
    ? akMT('rasp.apps.list.policyRollout', { version, percent: rolloutPercent })
    : akMT('rasp.apps.list.policyVersion', { version });

const column = createAkTableColumns<RaspAppListItem>();

/**
 * The list's columns. Each one also draws its own placeholder, at the size of
 * the value it stands for, so the table keeps its shape when the apps arrive.
 */
export const RASP_APP_COLUMNS = column.columns([
  column.accessor('platform', {
    header: () => akMT('rasp.apps.list.columns.platform'),
    meta: {
      width: '8%',
      placeholder: () => <AkSkeleton className="size-10" />,
    },
    cell: ({ getValue }) => <PlatformCell platform={getValue()} />,
  }),

  column.accessor('name', {
    header: () => akMT('rasp.apps.list.columns.app'),
    meta: {
      width: '17%',
      placeholder: (row) => (
        <span className="flex items-center gap-3">
          <AkSkeleton className="size-10 shrink-0" />
          {barOf(['60%', '45%', '70%', '50%', '55%'])(row)}
        </span>
      ),
    },
    cell: ({ row: { original: app } }) => {
      const name = raspAppDisplayName(app);

      return (
        <span className="flex min-w-0 items-center gap-3">
          <AppIcon iconUrl={app.iconUrl} name={name} />

          <AkRouterLink
            to="/dashboard/rasp/apps/$appId"
            params={{ appId: app.packageName }}
            className="min-w-0 truncate font-semibold"
            title={name}
            data-test-rasp-app-link
          >
            {name}
          </AkRouterLink>
        </span>
      );
    },
  }),

  column.accessor('packageName', {
    header: () => akMT('rasp.apps.list.columns.package'),
    meta: { width: '15%', placeholder: barOf(['85%', '75%', '90%', '70%', '80%']) },
    cell: ({ getValue }) => (
      <span className="block truncate" title={getValue()}>
        {getValue()}
      </span>
    ),
  }),

  column.accessor('protectedVia', {
    header: () => akMT('rasp.apps.list.columns.protectedVia'),
    meta: { width: '9%', placeholder: barOf(['55%', '40%', '55%', '55%', '40%']) },
    cell: ({ getValue }) => {
      const via = getValue();

      return via ? akMT(`rasp.apps.list.protectedVia.${via}`) : <NoValue />;
    },
  }),

  column.accessor('production', {
    header: () => akMT('rasp.apps.list.columns.production'),
    meta: { width: '18%', placeholder: barOf(['80%', '90%', '75%', '85%', '80%']) },
    cell: ({ getValue }) => {
      const production = getValue();

      return production ? (
        <span className="flex min-w-0 flex-col items-start gap-0.5">
          {production.version && (
            <span className="max-w-full truncate leading-4" title={production.version}>
              {production.version}
            </span>
          )}

          <RaspStatusChip
            status={PRODUCTION_STATUS[production.status]}
            label={akMT(`rasp.apps.list.production.${production.status}`)}
          />
        </span>
      ) : (
        <NoValue />
      );
    },
  }),

  column.accessor('policy', {
    header: () => akMT('rasp.apps.list.columns.policy'),
    meta: { width: '13%', placeholder: barOf(['30%', '25%', '35%', '30%', '25%']) },
    cell: ({ getValue }) => {
      const policy = getValue();

      return policy ? (
        <span className="block truncate" title={policyLabel(policy)}>
          {policyLabel(policy)}
        </span>
      ) : (
        <NoValue />
      );
    },
  }),

  column.accessor('dailyDetections', {
    header: () => akMT('rasp.apps.list.columns.detections'),
    meta: {
      width: '13%',
      placeholder: () => (
        <span className="flex items-center gap-3">
          <AkSkeleton
            className="shrink-0"
            width={`${TREND.width}px`}
            height={`${TREND.height}px`}
          />

          <AkSkeleton className="h-4" width="25%" />
        </span>
      ),
    },
    cell: ({ getValue }) => {
      const days = getValue();

      return days ? (
        <span className="flex min-w-0 items-center gap-2">
          <Sparkline
            {...TREND}
            trend={days}
            label={akMT('rasp.apps.list.trend', { days: days.map(formatRaspCount).join(', ') })}
          />

          <span
            className="truncate"
            title={formatRaspCount(totalRaspDetections(days))}
            data-test-rasp-app-detections
          >
            {formatRaspCompactCount(totalRaspDetections(days))}
          </span>
        </span>
      ) : (
        <NoValue />
      );
    },
  }),

  column.display({
    id: 'action',
    header: () => akMT('rasp.apps.list.columns.action'),
    meta: {
      width: '7%',
      placeholder: () => <AkSkeleton variant="circular" className="size-6" />,
    },
    cell: ({ row: { original: app } }) => (
      <AkRouterLink
        to="/dashboard/rasp/apps/$appId"
        params={{ appId: app.packageName }}
        className="inline-flex size-6 items-center justify-center"
        aria-label={akMT('rasp.apps.list.openApp', { app: raspAppDisplayName(app) })}
      >
        <AkIcon name="material-symbols:chevron-right" className="size-5" />
      </AkRouterLink>
    ),
  }),
]);
