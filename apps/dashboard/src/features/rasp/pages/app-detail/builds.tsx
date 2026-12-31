import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useMemo } from 'react';

import { RASP_BUILD_STATUSES } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspFilterSelect } from '@/features/rasp/components/rasp-filter-select';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppBuildsOptions, raspAppOverviewOptions } from '@/features/rasp/queries/apps';
import { raspBuildStatusName } from '@/features/rasp/utils/builds';

import { buildColumns } from './components/build-columns';
import { BuildDrawer } from './components/build-drawer';
import { isRaspLicenceExpired } from './utils';

/** How many builds a page may hold; the first is what the list opens with. */
const PAGE_SIZES = [10, 25, 50];

/** What the tab says of an app without a build, and the way to its first one. */
function NoBuilds({ appId }: Readonly<{ appId: string }>) {
  const canProtect = useRaspCan('enrollments:write');
  const { data: overview } = useQuery(raspAppOverviewOptions(useRaspOrganizationId(), appId));
  const picture = <ProjectListEmpty aria-hidden className="mb-4" />;

  if (overview?.app.path === 'sdk') {
    return (
      <RaspEmptyState
        picture={picture}
        title={akMT('rasp.apps.builds.sdkTitle')}
        hint={akMT('rasp.apps.builds.sdkHint')}
      />
    );
  }

  return (
    <RaspEmptyState
      picture={picture}
      title={akMT('rasp.apps.builds.emptyTitle')}
      hint={akMT('rasp.apps.builds.emptyHint')}
      action={
        canProtect &&
        overview &&
        !isRaspLicenceExpired(overview) && (
          <AkButton asChild size="sm">
            <Link to="/dashboard/rasp/apps/protect" search={{ app: appId }}>
              {akMT('rasp.apps.builds.protectBuild')}
            </Link>
          </AkButton>
        )
      }
    />
  );
}

/**
 * An app's Builds tab: every build, newest first, narrowed by its status. A
 * row and its Details button both open the build in a drawer; the filter, the
 * page and the open build are kept in the address.
 *
 * @param props.appId - The app.
 */
export function RaspAppBuilds({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const navigate = useNavigate({ from: '/dashboard/rasp/apps/$appId/builds' });

  const {
    status,
    limit = PAGE_SIZES[0],
    offset = 0,
    build,
  } = useSearch({ from: '/_authenticated/dashboard_/rasp/apps/$appId/builds' });

  const builds = useQuery(raspAppBuildsOptions(organizationId, appId, { status, limit, offset }));
  const overview = useQuery(raspAppOverviewOptions(organizationId, appId));
  const latestId = overview.data?.latestBuild?.id;

  const { change, columns } = useMemo(() => {
    const changeSearch = (next: {
      status?: typeof status;
      limit?: number;
      offset?: number;
      build?: string;
    }) => void navigate({ search: (search) => ({ ...search, ...next }), replace: true });

    return {
      change: changeSearch,
      columns: buildColumns({ latestId, onOpen: (id) => changeSearch({ build: id }) }),
    };
  }, [navigate, latestId]);

  const { data } = builds;
  const count = data?.count ?? data?.items.length ?? 0;
  const total = data?.total ?? count;
  const caption = akMT('rasp.apps.builds.caption');

  return (
    <>
      {(status || total > 1) && (
        <RaspFilterSelect
          label={akMT('rasp.apps.builds.columns.status')}
          anyLabel={akMT('rasp.apps.builds.allStatuses')}
          value={status ?? ''}
          options={RASP_BUILD_STATUSES.map((value) => ({
            value,
            label: raspBuildStatusName(value),
          }))}
          onChange={(next) => change({ status: next || undefined, offset: undefined })}
        />
      )}

      <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
        {builds.isPending && (
          <div role="status">
            <span className="sr-only">{akMT('rasp.apps.builds.loading')}</span>

            <TableSkeleton columns={columns} caption={caption} className="min-w-240" />
          </div>
        )}

        {builds.isError && !data && (
          <RaspErrorState error={builds.error} onRetry={() => void builds.refetch()} />
        )}

        {data && total === 0 && <NoBuilds appId={appId} />}

        {data && total > 0 && count === 0 && (
          <RaspEmptyState
            title={akMT('rasp.apps.builds.noneMatch')}
            action={
              <AkButton
                variant="outlined"
                color="neutral"
                size="sm"
                onClick={() => change({ status: undefined, offset: undefined })}
              >
                {akMT('rasp.threats.filters.clear')}
              </AkButton>
            }
          />
        )}

        {data && count > 0 && (
          <>
            <AkTable
              columns={columns}
              data={data.items}
              caption={caption}
              getRowId={(row) => row.id}
              onRowClick={(row) => change({ build: row.id })}
              className="min-w-240"
              hoverable
            />

            <AkPagination
              className="mt-0 rounded-none"
              totalItems={count}
              limit={limit}
              offset={offset}
              itemPerPageOptions={PAGE_SIZES}
              tableItemLabel={akMT('rasp.apps.builds.label')}
              perPageLabel={akMT('recordPerPage')}
              onPageChange={change}
              onItemPerPageChange={({ limit: size }) => change({ limit: size, offset: 0 })}
            />
          </>
        )}
      </section>

      <BuildDrawer id={build} onClose={() => change({ build: undefined })} />
    </>
  );
}
