import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useMemo, useState } from 'react';

import { ProjectService } from '@irene/api/services/project';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPagination, type AkPaginationPage } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import type { ApiOrganizationTeam } from '@irene/api/services/organization';

import {
  SectionEmpty,
  SectionLoader,
} from '@/features/projects/pages/project-settings/components/section-states';

import {
  addableTeamsOptions,
  projectSettingsKeys,
} from '@/features/projects/queries/project-settings';

import { ADDABLE_PAGE_SIZES } from '@/features/projects/pages/project-settings/utils/access-list';

import { DrawerSearch } from './drawer-search';

const column = createAkTableColumns<ApiOrganizationTeam>();

/**
 * The columns of the list a team is chosen from.
 *
 * @param isAdding - Whether a team is being added, which holds every row's control.
 * @param onAdd - Adds the team the control belongs to.
 * @returns The columns, with the cells each draws.
 */
function teamChoiceColumns(isAdding: boolean, onAdd: (team: ApiOrganizationTeam) => void) {
  return column.columns([
    column.accessor('name', {
      id: 'name',
      header: () => akMT('name'),
      cell: ({ getValue }) => (
        <AkTypography title={getValue()} noWrap>
          {getValue()}
        </AkTypography>
      ),
    }),

    column.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { width: '20%', align: 'center' },
      cell: ({ row }) => (
        <AkIconButton
          size="small"
          disabled={isAdding}
          onClick={() => onAdd(row.original)}
          aria-label={akMT('addTeam')}
          data-test-add-team-row-action={row.original.name}
        >
          <AkIcon name="material-symbols:person-add" />
        </AkIconButton>
      ),
    }),
  ]);
}

interface AddTeamDrawerProps {
  organizationId: number | string;
  projectId: string;
}

/**
 * Where an admin gives another team access to a project.
 *
 * The list leaves out the teams already on the project, so a team added here
 * drops out of it once both lists are read again. A team is added with read
 * access, which the table on the page then raises to write.
 *
 * @param props.organizationId - The organization the project belongs to.
 * @param props.projectId - The project to give access to.
 */
export function AddTeamDrawer({ organizationId, projectId }: Readonly<AddTeamDrawerProps>) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState({ limit: ADDABLE_PAGE_SIZES[0], offset: 0 });

  const params = useMemo(
    () => ({ limit: page.limit, offset: page.offset, q: query, exclude_project: projectId }),
    [page, query, projectId]
  );

  const { data, isPending, isPlaceholderData } = useQuery({
    ...addableTeamsOptions(organizationId, projectId, params),
    enabled: isOpen && organizationId !== '',
  });

  const addTeam = useMutation({
    mutationFn: (team: ApiOrganizationTeam) =>
      ProjectService.updateProjectTeamAccess(organizationId, team.id, projectId, false),

    onSuccess: () => {
      akNotify.success(akMT('projectTeamAdded'));
      setQuery('');
      void queryClient.invalidateQueries({ queryKey: projectSettingsKeys.all() });
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const addableTeamColumns = useMemo(
    () => teamChoiceColumns(addTeam.isPending, (team) => addTeam.mutate(team)),
    [addTeam]
  );

  const changePage = (next: AkPaginationPage) =>
    setPage({ limit: next.limit, offset: next.offset });

  const teams = data?.items ?? [];

  return (
    <Fragment>
      <AkButton
        variant="outlined"
        onClick={() => setIsOpen(true)}
        leftIcon={<AkIcon name="material-symbols:groups" />}
        data-test-add-team-button
      >
        {akMT('addTeam')}
      </AkButton>

      <AkDrawer open={isOpen} onOpenChange={setIsOpen}>
        <AkDrawerContent
          aria-describedby={undefined}
          className="w-160 max-w-full"
          data-test-add-team-drawer
        >
          <AkDrawerHeader
            title={akMT('projectSettings.drawerTitles.addTeam')}
            closeLabel={akMT('close')}
          />

          <AkDrawerBody noGutter className="flex flex-col gap-3.5 px-5.25 py-3.5">
            <DrawerSearch
              query={query}
              placeholder={akMT('searchTeam')}
              onSearch={(next) => {
                setQuery(next);
                setPage((current) => ({ ...current, offset: 0 }));
              }}
            />

            {isPending && <SectionLoader />}

            {!isPending && teams.length === 0 && <SectionEmpty text={akMT('noTeams')} />}

            {!isPending && teams.length > 0 && (
              <div className="flex w-full flex-col">
                <AkTable
                  columns={addableTeamColumns}
                  data={teams}
                  getRowId={(team) => String(team.id)}
                  caption={akMT('teams')}
                  aria-busy={isPlaceholderData}
                  wrapperClassName={isPlaceholderData ? 'opacity-60' : undefined}
                  data-test-add-team-table
                />

                <AkPagination
                  variant="compact"
                  totalItems={data?.count ?? 0}
                  limit={page.limit}
                  offset={page.offset}
                  itemPerPageOptions={ADDABLE_PAGE_SIZES}
                  onPageChange={changePage}
                  onItemPerPageChange={changePage}
                  tableItemLabel={akMT('teams')}
                  perPageLabel={akMT('recordPerPage')}
                />
              </div>
            )}
          </AkDrawerBody>
        </AkDrawerContent>
      </AkDrawer>
    </Fragment>
  );
}
