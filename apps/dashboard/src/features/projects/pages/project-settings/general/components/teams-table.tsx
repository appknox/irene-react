import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { ProjectService, type ApiProjectTeam } from '@irene/api/services/project';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { openThroughHost } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPagination, type AkPaginationPage } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns, type AkTableColumn } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  SectionEmpty,
  SectionLoader,
} from '@/features/projects/pages/project-settings/components/section-states';

import {
  ACCESS_PAGE_SIZES,
  rewriteAccessRow,
} from '@/features/projects/pages/project-settings/utils/access-list';

import {
  projectSettingsKeys,
  projectTeamsOptions,
} from '@/features/projects/queries/project-settings';

import { organizationTeamsPath } from '@/features/projects/pages/project-settings/utils/navigation';

const column = createAkTableColumns<ApiProjectTeam>();

interface TeamColumnOptions {
  isAdmin: boolean;
  isChangingAccess: boolean;
  onAccessChange: (team: ApiProjectTeam, write: boolean) => void;
  onRemove: (team: ApiProjectTeam) => void;
}

/**
 * The team table's columns.
 *
 * A member sees the teams alone, since the controls beside them are an admin's.
 *
 * @param options.isAdmin - Whether the reader may change access and remove a team.
 * @param options.isChangingAccess - Whether a write is in flight, which holds every checkbox.
 * @param options.onAccessChange - Grants or withdraws edit access for one team.
 * @param options.onRemove - Asks for one team to be removed.
 * @returns The columns, with the cells each draws.
 */
function buildTeamColumns({
  isAdmin,
  isChangingAccess,
  onAccessChange,
  onRemove,
}: Readonly<TeamColumnOptions>): Array<AkTableColumn<ApiProjectTeam>> {
  const teamNameColumn = column.display({
    id: 'team',
    header: () => akMT('teams'),
    cell: ({ row }) => <TeamCell team={row.original} />,
  });

  if (!isAdmin) {
    return [teamNameColumn];
  }

  return [
    teamNameColumn,
    column.display({
      id: 'edit-access',
      header: () => akMT('editAccess'),
      meta: { align: 'center' },
      cell: ({ row }) => (
        <AkCheckbox
          checked={row.original.write}
          disabled={isChangingAccess}
          onCheckedChange={(write) => onAccessChange(row.original, write === true)}
          aria-label={akMT('editAccess')}
          data-test-project-settings-team-access={row.original.name}
        />
      ),
    }),

    column.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { align: 'right' },
      cell: ({ row }) => (
        <AkIconButton
          onClick={() => onRemove(row.original)}
          aria-label={akMT('delete')}
          data-test-project-settings-team-delete={row.original.name}
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      ),
    }),
  ];
}

interface TeamsTableProps {
  organizationId: number | string;
  projectId: string;
  isAdmin: boolean;
}

/**
 * The teams given access to a project.
 *
 * An admin may change whether a team writes as well as reads, and may withdraw
 * a team's access; everyone else sees the list alone, which is why the two
 * trailing columns are only built for an admin.
 *
 * @param props.organizationId - The organization the project belongs to.
 * @param props.projectId - The project whose access is listed.
 * @param props.isAdmin - Whether the reader administers the organization.
 */
export function TeamsTable({ organizationId, projectId, isAdmin }: Readonly<TeamsTableProps>) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState({ limit: ACCESS_PAGE_SIZES[0], offset: 0 });
  const [teamToRemove, setTeamToRemove] = useState<ApiProjectTeam | null>(null);

  const teamsListOptions = projectTeamsOptions(organizationId, projectId, page);
  const { data: teamsPage, isPending, isPlaceholderData } = useQuery(teamsListOptions);

  const reloadTeams = () =>
    void queryClient.invalidateQueries({ queryKey: projectSettingsKeys.teamsAll(projectId) });

  const changeAccess = useMutation({
    mutationFn: ({ team, write }: { team: ApiProjectTeam; write: boolean }) =>
      ProjectService.updateProjectTeamAccess(organizationId, team.id, projectId, write),

    /* The box draws from the cached page, so the new value is written there before
       the request goes out; otherwise it sits on the old one for a whole round trip. */
    onMutate: async ({ team, write }) => {
      await queryClient.cancelQueries({ queryKey: teamsListOptions.queryKey });

      const pageBeforeWrite = queryClient.getQueryData(teamsListOptions.queryKey);

      queryClient.setQueryData(teamsListOptions.queryKey, (current) =>
        rewriteAccessRow(current, team.id, { write })
      );

      return { pageBeforeWrite };
    },

    onSuccess: () => akNotify.success(akMT('permissionChanged')),

    onError: (error, _change, context) => {
      queryClient.setQueryData(teamsListOptions.queryKey, context?.pageBeforeWrite);
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },

    // The server decides: a refusal and an acceptance both end on what it holds.
    onSettled: () => reloadTeams(),
  });

  const removeTeam = useMutation({
    mutationFn: (team: ApiProjectTeam) =>
      ProjectService.removeProjectTeam(organizationId, team.id, projectId),

    onSuccess: () => {
      akNotify.success(akMT('teamRemoved'));
      setTeamToRemove(null);
      reloadTeams();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const projectTeamColumns: Array<AkTableColumn<ApiProjectTeam>> = useMemo(
    () =>
      buildTeamColumns({
        isAdmin,
        isChangingAccess: changeAccess.isPending,
        onAccessChange: (team, write) => changeAccess.mutate({ team, write }),
        onRemove: setTeamToRemove,
      }),
    [isAdmin, changeAccess]
  );

  if (isPending) {
    return <SectionLoader />;
  }

  const teams = teamsPage?.items ?? [];

  if (teams.length === 0) {
    return <SectionEmpty text={akMT('noTeams')} />;
  }

  const changePage = (next: AkPaginationPage) =>
    setPage({ limit: next.limit, offset: next.offset });

  return (
    <div className="flex w-full flex-col" data-test-project-settings-teams-table>
      <AkTable
        columns={projectTeamColumns}
        data={teams}
        getRowId={(team) => String(team.id)}
        caption={akMT('teams')}
        aria-busy={isPlaceholderData}
        wrapperClassName={isPlaceholderData ? 'opacity-60' : undefined}
      />

      <AkPagination
        totalItems={teamsPage?.count ?? 0}
        limit={page.limit}
        offset={page.offset}
        itemPerPageOptions={ACCESS_PAGE_SIZES}
        onPageChange={changePage}
        onItemPerPageChange={changePage}
        tableItemLabel={akMT('teams')}
        perPageLabel={akMT('recordPerPage')}
      />

      <AkConfirmBox
        isOpen={teamToRemove !== null}
        description={akMT('confirmBox.removeProjectTeam')}
        confirmText={akMT('ok')}
        isWorking={removeTeam.isPending}
        blurOverlay
        onConfirm={() => teamToRemove !== null && removeTeam.mutate(teamToRemove)}
        onCancel={() => setTeamToRemove(null)}
      />
    </div>
  );
}

interface TeamCellProps {
  team: ApiProjectTeam;
}

/**
 * One team's row: its name, which opens the organization's team list filtered
 * to it, and how many people are in it.
 *
 * @param props.team - The team the row is of.
 */
function TeamCell({ team }: Readonly<TeamCellProps>) {
  const teamListPath = organizationTeamsPath(team.name);

  return (
    <div className="flex flex-col" data-test-project-settings-team-info>
      <a
        href={teamListPath}
        onClick={openThroughHost(teamListPath)}
        className="mb-1 w-fit font-semibold text-primary hover:underline"
        data-test-project-settings-team-link
      >
        <AkTypography tag="span" variant="h5" fontWeight="medium" color="inherit">
          {team.name}
        </AkTypography>
      </a>

      <AkTypography variant="body2" color="textSecondary">
        {team.members_count} {akMT('members')}
      </AkTypography>
    </div>
  );
}
