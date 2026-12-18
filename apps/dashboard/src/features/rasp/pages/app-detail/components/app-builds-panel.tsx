import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppBuildRow } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppBuildsOptions } from '@/features/rasp/queries/apps';
import { raspBuildStatus } from '@/features/rasp/utils/builds';

const buildColumn = createAkTableColumns<ApiRaspAppBuildRow>();

/**
 * A digest set in the monospace face, broken anywhere so it fits its cell.
 *
 * @param props.value - The digest.
 */
function Digest({ value }: Readonly<{ value: string }>) {
  return (
    <AkTypography tag="span" variant="body2" className="font-mono text-sm break-all">
      {value}
    </AkTypography>
  );
}

const BUILD_COLUMNS = buildColumn.columns([
  buildColumn.accessor('status', {
    header: () => akMT('rasp.apps.builds.columns.status'),
    meta: { width: '12%' },
    cell: ({ getValue }) => (
      <RaspStatusChip status={raspBuildStatus(getValue())} label={getValue()} />
    ),
  }),

  buildColumn.accessor('kind', {
    header: () => akMT('rasp.apps.builds.columns.kind'),
    meta: { width: '8%' },
  }),

  buildColumn.accessor('sourceName', {
    header: () => akMT('rasp.apps.builds.columns.source'),
    meta: { width: '28%' },
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        <AkTypography tag="span" variant="body2" breakWord>
          {row.original.sourceName}
        </AkTypography>

        <Digest value={row.original.sourceSha256 ?? akMT('rasp.apps.builds.noDigest')} />
      </div>
    ),
  }),

  buildColumn.accessor('outputSha256', {
    header: () => akMT('rasp.apps.builds.columns.output'),
    meta: { width: '24%' },
    cell: ({ getValue }) => <Digest value={getValue() ?? akMT('rasp.common.none')} />,
  }),

  buildColumn.accessor('profileRevision', {
    header: () => akMT('rasp.apps.builds.columns.profile'),
    meta: { width: '12%' },
    cell: ({ getValue }) => akMT('rasp.apps.builds.revision', { revision: getValue() }),
  }),

  buildColumn.accessor('createdAt', {
    header: () => akMT('rasp.apps.builds.columns.created'),
    meta: { width: '16%' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" variant="body2" color="textSecondary" className="font-mono">
        {getValue()?.replace('T', ' ').slice(0, 19) ?? akMT('rasp.common.none')}
      </AkTypography>
    ),
  }),
]);

/**
 * An app's wrap jobs, newest first, a page of 50 at a time. Sources are named
 * by their display names only, never a server path.
 *
 * @param props.appId - The app.
 */
export function RaspAppBuildsPanel({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const [cursor, setCursor] = useState('');
  const builds = useQuery(raspAppBuildsOptions(organizationId, appId, cursor));
  const nextCursor = builds.data?.nextCursor;

  return (
    <RaspPanel
      title={akMT('rasp.apps.builds.title')}
      note={akMT('rasp.apps.builds.note')}
      actions={
        nextCursor && (
          <AkButton
            variant="outlined"
            color="neutral"
            size="sm"
            onClick={() => setCursor(nextCursor)}
            data-test-rasp-builds-next
          >
            {akMT('rasp.apps.builds.nextPage')}
          </AkButton>
        )
      }
    >
      {builds.isPending && <RaspLoadingState />}

      {builds.isError && (
        <RaspErrorState error={builds.error} onRetry={() => void builds.refetch()} />
      )}

      {builds.isSuccess && (
        <AkTable
          columns={BUILD_COLUMNS}
          data={builds.data.items}
          caption={akMT('rasp.apps.builds.title')}
          getRowId={(build) => build.id}
          emptyState={
            <RaspEmptyState
              title={akMT('rasp.apps.builds.emptyTitle')}
              hint={akMT('rasp.apps.builds.emptyHint')}
            />
          }
        />
      )}
    </RaspPanel>
  );
}
