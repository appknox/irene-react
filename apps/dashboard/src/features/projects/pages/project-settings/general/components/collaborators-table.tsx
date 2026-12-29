import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { ProjectService, type ApiProjectCollaborator } from '@irene/api/services/project';
import { getApiErrorMessage } from '@irene/api/utils/errors';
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
  projectCollaboratorsOptions,
  projectSettingsKeys,
} from '@/features/projects/queries/project-settings';

const column = createAkTableColumns<ApiProjectCollaborator>();

interface CollaboratorColumnOptions {
  isAdmin: boolean;
  isChangingAccess: boolean;
  onAccessChange: (id: number, write: boolean) => void;
  onRemove: (collaborator: ApiProjectCollaborator) => void;
}

/**
 * The collaborator table's columns.
 *
 * A member sees the people alone, since the controls beside them are an admin's.
 *
 * @param options.isAdmin - Whether the reader may change access and remove a collaborator.
 * @param options.isChangingAccess - Whether a write is in flight, which holds every checkbox.
 * @param options.onAccessChange - Grants or withdraws edit access for one collaborator.
 * @param options.onRemove - Asks for one collaborator to be removed.
 * @returns The columns, with the cells each draws.
 */
function buildCollaboratorColumns({
  isAdmin,
  isChangingAccess,
  onAccessChange,
  onRemove,
}: Readonly<CollaboratorColumnOptions>): Array<AkTableColumn<ApiProjectCollaborator>> {
  const personColumn = column.display({
    id: 'collaborator',
    header: () => akMT('collaborators'),
    cell: ({ row }) => <CollaboratorCell collaborator={row.original} />,
  });

  if (!isAdmin) {
    return [personColumn];
  }

  return [
    personColumn,

    column.display({
      id: 'edit-access',
      header: () => akMT('editAccess'),
      meta: { align: 'center' },
      cell: ({ row }) => (
        <AkCheckbox
          checked={row.original.write}
          disabled={isChangingAccess}
          onCheckedChange={(write) => onAccessChange(row.original.id, write === true)}
          aria-label={akMT('editAccess')}
          data-test-project-settings-collaborator-access={row.original.username}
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
          data-test-project-settings-collaborator-delete={row.original.username}
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      ),
    }),
  ];
}

interface CollaboratorsTableProps {
  organizationId: number | string;
  projectId: string;
  isAdmin: boolean;
}

/**
 * The people given access to a project directly rather than through a team.
 *
 * As with the teams, an admin may change whether they write as well as read,
 * and may withdraw their access; everyone else sees the list alone.
 *
 * @param props.organizationId - The organization the project belongs to.
 * @param props.projectId - The project whose access is listed.
 * @param props.isAdmin - Whether the reader administers the organization.
 */
export function CollaboratorsTable({
  organizationId,
  projectId,
  isAdmin,
}: Readonly<CollaboratorsTableProps>) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState({ limit: ACCESS_PAGE_SIZES[0], offset: 0 });

  const [collaboratorToRemove, setCollaboratorToRemove] = useState<ApiProjectCollaborator | null>(
    null
  );

  const listOptions = projectCollaboratorsOptions(organizationId, projectId, page);
  const { data, isPending, isPlaceholderData } = useQuery(listOptions);

  const reloadCollaborators = () =>
    void queryClient.invalidateQueries({
      queryKey: projectSettingsKeys.collaboratorsAll(projectId),
    });

  const changeAccess = useMutation({
    mutationFn: ({ id, write }: { id: number; write: boolean }) =>
      ProjectService.updateProjectCollaboratorAccess(organizationId, projectId, id, write),

    /* The box draws from the cached page, so the new value is written there before
       the request goes out; otherwise it sits on the old one for a whole round trip. */
    onMutate: async ({ id, write }) => {
      await queryClient.cancelQueries({ queryKey: listOptions.queryKey });

      const pageBeforeWrite = queryClient.getQueryData(listOptions.queryKey);

      queryClient.setQueryData(listOptions.queryKey, (current) =>
        rewriteAccessRow(current, id, { write })
      );

      return { pageBeforeWrite };
    },

    onSuccess: () => akNotify.success(akMT('permissionChanged')),

    onError: (error, _access, context) => {
      queryClient.setQueryData(listOptions.queryKey, context?.pageBeforeWrite);
      akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));
    },

    // The server decides: a refusal and an acceptance both end on what it holds.
    onSettled: () => reloadCollaborators(),
  });

  const removeCollaborator = useMutation({
    mutationFn: (collaborator: ApiProjectCollaborator) =>
      ProjectService.removeProjectCollaborator(organizationId, projectId, collaborator.id),

    onSuccess: () => {
      akNotify.success(akMT('collaboratorRemoved'));
      setCollaboratorToRemove(null);
      reloadCollaborators();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const projectCollaboratorColumns: Array<AkTableColumn<ApiProjectCollaborator>> = useMemo(
    () =>
      buildCollaboratorColumns({
        isAdmin,
        isChangingAccess: changeAccess.isPending,
        onAccessChange: (id, write) => changeAccess.mutate({ id, write }),
        onRemove: setCollaboratorToRemove,
      }),
    [isAdmin, changeAccess]
  );

  if (isPending) {
    return <SectionLoader />;
  }

  const collaborators = data?.items ?? [];

  if (collaborators.length === 0) {
    return <SectionEmpty text={akMT('noCollaborators')} />;
  }

  const changePage = (next: AkPaginationPage) =>
    setPage({ limit: next.limit, offset: next.offset });

  return (
    <div className="flex w-full flex-col" data-test-project-settings-collaborators-table>
      <AkTable
        columns={projectCollaboratorColumns}
        data={collaborators}
        getRowId={(collaborator) => String(collaborator.id)}
        caption={akMT('collaborators')}
        aria-busy={isPlaceholderData}
        wrapperClassName={isPlaceholderData ? 'opacity-60' : undefined}
      />

      <AkPagination
        totalItems={data?.count ?? 0}
        limit={page.limit}
        offset={page.offset}
        itemPerPageOptions={ACCESS_PAGE_SIZES}
        onPageChange={changePage}
        onItemPerPageChange={changePage}
        tableItemLabel={akMT('collaborators')}
        perPageLabel={akMT('recordPerPage')}
      />

      <AkConfirmBox
        isOpen={collaboratorToRemove !== null}
        description={akMT('confirmBox.removeProjectCollaborator')}
        confirmText={akMT('ok')}
        isWorking={removeCollaborator.isPending}
        blurOverlay
        onConfirm={() =>
          collaboratorToRemove !== null && removeCollaborator.mutate(collaboratorToRemove)
        }
        onCancel={() => setCollaboratorToRemove(null)}
      />
    </div>
  );
}

interface CollaboratorCellProps {
  collaborator: ApiProjectCollaborator;
}

/**
 * One collaborator's row: who they are and the address they are reached at.
 *
 * @param props.collaborator - The person the row is of.
 */
function CollaboratorCell({ collaborator }: Readonly<CollaboratorCellProps>) {
  return (
    <div className="flex flex-col" data-test-project-settings-collaborator-info>
      <AkTypography variant="h6" fontWeight="medium" gutterBottom>
        {collaborator.username}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary">
        {collaborator.email}
      </AkTypography>
    </div>
  );
}
