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
import type { ApiOrganizationMembership } from '@irene/api/services/organization';

import {
  SectionEmpty,
  SectionLoader,
} from '@/features/projects/pages/project-settings/components/section-states';

import {
  organizationMembersOptions,
  organizationUserOptions,
  projectSettingsKeys,
} from '@/features/projects/queries/project-settings';

import { ADDABLE_PAGE_SIZES } from '@/features/projects/pages/project-settings/utils/access-list';

import { DrawerSearch } from './drawer-search';

const column = createAkTableColumns<ApiOrganizationMembership>();

/**
 * The columns of the list a collaborator is chosen from.
 *
 * @param organizationId - The organization the people are read from.
 * @param isAdding - Whether someone is being added, which holds every row's control.
 * @param onAdd - Adds the person the control belongs to.
 * @returns The columns, with the cells each draws.
 */
function memberChoiceColumns(
  organizationId: number | string,
  isAdding: boolean,
  onAdd: (member: ApiOrganizationMembership) => void
) {
  return column.columns([
    column.display({
      id: 'name',
      header: () => akMT('name'),
      cell: ({ row }) => (
        <MemberName organizationId={organizationId} userId={row.original.member} />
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
          aria-label={akMT('addCollaborator')}
          data-test-add-collaborator-row-action={row.original.member}
        >
          <AkIcon name="material-symbols:person-add" />
        </AkIconButton>
      ),
    }),
  ]);
}

interface AddCollaboratorDrawerProps {
  organizationId: number | string;
  projectId: string;
}

/**
 * Where someone is given access to a project directly.
 *
 * Everyone in the organization is listed, including those who already have
 * access: the server offers no filter for the ones that do, so adding someone
 * twice is accepted and changes nothing.
 *
 * @param props.organizationId - The organization to pick people from.
 * @param props.projectId - The project to give access to.
 */
export function AddCollaboratorDrawer({
  organizationId,
  projectId,
}: Readonly<AddCollaboratorDrawerProps>) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState({ limit: ADDABLE_PAGE_SIZES[0], offset: 0 });

  const params = useMemo(
    () => ({ limit: page.limit, offset: page.offset, q: query }),
    [page, query]
  );

  const { data, isPending, isPlaceholderData } = useQuery({
    ...organizationMembersOptions(organizationId, params),
    enabled: isOpen && organizationId !== '',
  });

  const addCollaborator = useMutation({
    mutationFn: (member: ApiOrganizationMembership) =>
      ProjectService.addProjectCollaborator(organizationId, projectId, member.member),

    onSuccess: () => {
      akNotify.success(akMT('projectCollaboratorAdded'));
      setQuery('');

      void queryClient.invalidateQueries({
        queryKey: projectSettingsKeys.collaboratorsAll(projectId),
      });
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const addableMemberColumns = useMemo(
    () =>
      memberChoiceColumns(organizationId, addCollaborator.isPending, (member) =>
        addCollaborator.mutate(member)
      ),
    [addCollaborator, organizationId]
  );

  const changePage = (next: AkPaginationPage) =>
    setPage({ limit: next.limit, offset: next.offset });

  // Newest first, which is the order the host lists them in.
  const members = useMemo(
    () =>
      [...(data?.items ?? [])].sort((a, b) => Date.parse(b.created_on) - Date.parse(a.created_on)),
    [data?.items]
  );

  return (
    <Fragment>
      <AkButton
        variant="outlined"
        onClick={() => setIsOpen(true)}
        leftIcon={<AkIcon name="material-symbols:person-add" />}
        data-test-add-collaborator-button
      >
        {akMT('addCollaborator')}
      </AkButton>

      <AkDrawer open={isOpen} onOpenChange={setIsOpen}>
        <AkDrawerContent
          aria-describedby={undefined}
          className="w-160 max-w-full"
          data-test-add-collaborator-drawer
        >
          <AkDrawerHeader
            title={akMT('projectSettings.drawerTitles.addCollaborator')}
            closeLabel={akMT('close')}
          />

          <AkDrawerBody noGutter className="flex flex-col gap-3.5 px-5.25 py-3.5">
            <DrawerSearch
              query={query}
              placeholder={akMT('searchCollaborator')}
              onSearch={(next) => {
                setQuery(next);
                setPage((current) => ({ ...current, offset: 0 }));
              }}
            />

            {isPending && <SectionLoader />}

            {!isPending && members.length === 0 && <SectionEmpty text={akMT('noMembers')} />}

            {!isPending && members.length > 0 && (
              <div className="flex w-full flex-col">
                <AkTable
                  columns={addableMemberColumns}
                  data={members}
                  getRowId={(member) => String(member.member)}
                  caption={akMT('collaborators')}
                  aria-busy={isPlaceholderData}
                  wrapperClassName={isPlaceholderData ? 'opacity-60' : undefined}
                  data-test-add-collaborator-table
                />

                <AkPagination
                  variant="compact"
                  totalItems={data?.count ?? 0}
                  limit={page.limit}
                  offset={page.offset}
                  itemPerPageOptions={ADDABLE_PAGE_SIZES}
                  onPageChange={changePage}
                  onItemPerPageChange={changePage}
                  tableItemLabel={akMT('collaborators')}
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

interface MemberNameProps {
  organizationId: number | string;
  userId: number;
}

/**
 * What one member is called.
 *
 * The member list carries the account's id and nothing else about them, so the
 * name costs a request per row. It is held for the session, so a second page
 * and a reopened drawer draw from what was already read.
 *
 * @param props.organizationId - The organization the account belongs to.
 * @param props.userId - The account to name.
 */
function MemberName({ organizationId, userId }: Readonly<MemberNameProps>) {
  const { data: user } = useQuery(organizationUserOptions(organizationId, userId));

  return (
    <AkTypography title={user?.username} noWrap data-test-add-collaborator-member-name>
      {user?.username}
    </AkTypography>
  );
}
