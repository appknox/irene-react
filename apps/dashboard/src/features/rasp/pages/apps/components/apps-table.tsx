import { useMemo, useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppRow, ApiRaspEventsDigest } from '@irene/api/services/rasp';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { formatRaspCount } from '@/features/rasp/utils/format';

/** The platform filter's value for every platform. */
const ALL_PLATFORMS = 'all';

/** One app, with its last day's detections joined from the digest. */
interface RaspAppListRow extends ApiRaspAppRow {
  detections: number;
  blocked: number;
}

const appColumn = createAkTableColumns<RaspAppListRow>();

const APP_COLUMNS = appColumn.columns([
  appColumn.accessor('appId', {
    header: () => akMT('rasp.apps.list.columns.app'),
    meta: { width: '28%' },
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col">
        <AkRouterLink
          to="/dashboard/rasp/apps/$appId"
          params={{ appId: row.original.appId }}
          className="font-semibold break-all"
          data-test-rasp-app-link
        >
          {row.original.appId}
        </AkRouterLink>

        <AkTypography tag="span" variant="body2" color="textSecondary" className="font-mono">
          {row.original.platform}
        </AkTypography>
      </div>
    ),
  }),

  appColumn.accessor('platform', {
    header: () => akMT('rasp.apps.list.columns.platform'),
    meta: { width: '12%' },
    cell: ({ getValue }) => <RaspTag label={getValue()} />,
  }),

  appColumn.accessor('path', {
    header: () => akMT('rasp.apps.list.columns.path'),
    meta: { width: '12%' },
    cell: ({ getValue }) => (
      <RaspStatusChip
        status={getValue() === 'sdk' ? 'ok' : 'off'}
        label={getValue() ?? akMT('rasp.common.unknown')}
      />
    ),
  }),

  appColumn.accessor('createdAt', {
    header: () => akMT('rasp.apps.list.columns.enrolled'),
    meta: { width: '20%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} />,
  }),

  appColumn.accessor('detections', {
    header: () => akMT('rasp.apps.list.columns.detections24h'),
    meta: { width: '15%', align: 'right' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  appColumn.accessor('blocked', {
    header: () => akMT('rasp.apps.list.columns.blocked'),
    meta: { width: '13%', align: 'right' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),
]);

/** Props for `RaspAppsTable`. */
interface RaspAppsTableProps {
  apps: ApiRaspAppRow[];
  digest?: ApiRaspEventsDigest;
}

/**
 * The enrolled apps, each with the last day's detections and blocks from the
 * digest, narrowed by an app id and a platform. An app the digest does not
 * name had none, so it reads 0.
 *
 * @param props.apps - The enrolled apps.
 * @param props.digest - The last day's detections per app; every count is 0 until it answers.
 */
export function RaspAppsTable({ apps, digest }: Readonly<RaspAppsTableProps>) {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState(ALL_PLATFORMS);

  const platforms = useMemo(() => [...new Set(apps.map((app) => app.platform))].sort(), [apps]);

  const rows = useMemo(() => {
    const byApp = new Map((digest?.byApp ?? []).map((entry) => [entry.appId, entry]));
    const needle = query.trim().toLowerCase();

    return apps
      .filter((app) => platform === ALL_PLATFORMS || app.platform === platform)
      .filter((app) => app.appId.toLowerCase().includes(needle))
      .map((app) => ({
        ...app,
        detections: byApp.get(app.appId)?.count ?? 0,
        blocked: byApp.get(app.appId)?.blocked ?? 0,
      }));
  }, [apps, digest, platform, query]);

  return (
    <div className="flex flex-col" data-test-rasp-apps-table>
      <div className="flex flex-wrap items-end gap-4 px-4 py-3">
        <div className="flex w-60 flex-col gap-1">
          <AkLabel htmlFor="rasp-apps-filter" size="small">
            {akMT('rasp.apps.list.filterLabel')}
          </AkLabel>

          <AkInput
            id="rasp-apps-filter"
            value={query}
            placeholder={akMT('rasp.apps.list.filterPlaceholder')}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="flex w-40 flex-col gap-1">
          <AkLabel id="rasp-apps-platform-label" size="small">
            {akMT('rasp.apps.list.platformLabel')}
          </AkLabel>

          <AkSelect value={platform} onValueChange={setPlatform}>
            <AkSelectTrigger aria-labelledby="rasp-apps-platform-label" className="h-9 w-full">
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              <AkSelectItem value={ALL_PLATFORMS}>
                {akMT('rasp.apps.list.allPlatforms')}
              </AkSelectItem>

              {platforms.map((option) => (
                <AkSelectItem key={option} value={option}>
                  {option}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        </div>
      </div>

      <AkTable
        columns={APP_COLUMNS}
        data={rows}
        caption={akMT('rasp.apps.list.tableCaption')}
        getRowId={(app) => `${app.appId}:${app.platform}`}
        emptyState={<RaspEmptyState title={akMT('rasp.apps.list.noMatch')} />}
      />
    </div>
  );
}
