import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { ServiceAccountService, type ApiServiceAccount } from '@irene/api/services/service-account';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import type { ApiOrganizationProject } from '@irene/api/services/organization';

import { serviceAccountKeys, serviceAccountProjectsOptions } from '@/queries/service-account';

import { AddProjectDrawer } from './add-project-drawer';
import { ConfirmDrawer } from './confirm-drawer';
import { SectionCard } from './section-card';
import { EditControl, EditFooter } from './section-edit';
import { SelectedProjectList } from './selected-project-list';
import { PROJECT_PAGE_SIZES, type ListedProject } from './selected-project-rows';

interface SelectedProjectSectionProps {
  serviceAccount: ApiServiceAccount;
  isEditing: boolean;
  onEdit: () => void;
  onClose: () => void;
}

/** A line of explanation under a control, which irene marks with the same small icon. */
function Note({ children }: Readonly<{ children: string }>) {
  return (
    <div className="mt-1.75 flex items-center gap-1">
      <AkIcon name="material-symbols:info" className="size-4 text-foreground" aria-hidden />

      <AkTypography>{children}</AkTypography>
    </div>
  );
}

/**
 * Which projects an existing account reaches.
 *
 * An account reaches either everything the organization has or only the
 * projects listed here. Both the access and the list are changed in one
 * sitting, as irene changes them: a project chosen while the section is open is
 * only written once Update is pressed, and until then the list shows what the
 * account would reach rather than what it reaches now. Taking a project off an
 * account that already has it is written straight away, over a question.
 *
 * @param props.serviceAccount - The account this section is of.
 * @param props.isEditing - Whether the section is open for changes.
 * @param props.onEdit - Called to open it.
 * @param props.onClose - Called once it is done, by saving or by leaving it as it was.
 */
export function SelectedProjectSection({
  serviceAccount,
  isEditing,
  onEdit,
  onClose,
}: Readonly<SelectedProjectSectionProps>) {
  const queryClient = useQueryClient();

  const [page, setPage] = useState({ limit: PROJECT_PAGE_SIZES[0] ?? 5, offset: 0 });
  const [chosenAccess, setChosenAccess] = useState<boolean | null>(null);
  const [staged, setStaged] = useState<ApiOrganizationProject[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const [removing, setRemoving] = useState<{ project: ListedProject; packageName: string } | null>(
    null
  );

  /* What the account reaches now, or what this sitting would make it reach. */
  const allProjects = chosenAccess ?? serviceAccount.all_projects;

  /*
    Until the account itself is saved it still reaches every project, so there is no list
    of its own to show: what it would reach is what was chosen here. irene asks for the
    Update in so many words, since nothing is written until it is pressed.
  */
  const mustSaveFirst = isEditing && serviceAccount.all_projects && !allProjects;
  const isShowingChoice = mustSaveFirst || staged.length > 0;

  const onAccount = useQuery({
    ...serviceAccountProjectsOptions(serviceAccount.id, page),
    enabled: !allProjects && !isShowingChoice,
  });

  const reportRefusal = (error: unknown) =>
    akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));

  const refreshProjects = () =>
    queryClient.invalidateQueries({ queryKey: serviceAccountKeys.projectsList(serviceAccount.id) });

  const close = () => {
    setChosenAccess(null);
    setStaged([]);
    setPage({ limit: PROJECT_PAGE_SIZES[0] ?? 5, offset: 0 });
    onClose();
  };

  /*
    The account is saved first, since a project may only be added to one that reaches a
    chosen few. What fails to be added stays chosen, so pressing Update again takes up
    where it left off, which is what irene does with them.
  */
  const save = useMutation({
    mutationFn: async () => {
      if (allProjects !== serviceAccount.all_projects) {
        await ServiceAccountService.updateServiceAccount(serviceAccount, {
          all_projects: allProjects,
        });
      }

      const settled = await Promise.allSettled(
        staged.map((project) =>
          ServiceAccountService.addServiceAccountProject(serviceAccount.id, project.id)
        )
      );

      /* A project the account cannot be given stays staged, so it can be sent again. */
      return staged.filter((_, index) => settled[index]?.status === 'rejected');
    },

    onSuccess: async (refused) => {
      setStaged(refused);

      await queryClient.invalidateQueries({
        queryKey: serviceAccountKeys.detail(serviceAccount.id),
      });

      await refreshProjects();

      if (refused.length > 0) {
        akNotify.error(
          akMT('serviceAccountModule.addProjectsFailedMsg', { count: refused.length })
        );

        return;
      }

      akNotify.success(akMT('serviceAccountModule.editSuccessMsg'));
      close();
    },

    onError: reportRefusal,
  });

  const removeFromAccount = useMutation({
    mutationFn: (serviceAccountProjectId: number) =>
      ServiceAccountService.deleteServiceAccountProject(serviceAccountProjectId),

    onSuccess: async () => {
      akNotify.success(akMT('serviceAccountModule.removeProjectSuccessMsg'));
      setRemoving(null);

      await refreshProjects();
    },

    onError: reportRefusal,
  });

  const chosenRows: ListedProject[] = staged.map((project) => ({
    key: `chosen-${project.id}`,
    projectId: project.id,
  }));

  const accountRows: ListedProject[] = (onAccount.data?.items ?? []).map((onAccountProject) => ({
    key: `on-account-${onAccountProject.id}`,
    projectId: onAccountProject.project,
    onAccountId: onAccountProject.id,
  }));

  const rows = isShowingChoice
    ? chosenRows.slice(page.offset, page.offset + page.limit)
    : accountRows;

  const totalCount = isShowingChoice ? staged.length : (onAccount.data?.count ?? 0);

  const takeOff = (project: ListedProject, packageName: string) => {
    if (project.onAccountId !== undefined) {
      setRemoving({ project, packageName });

      return;
    }

    /* Nothing was written for a project only chosen here, so it is simply dropped. */
    setStaged((chosen) => chosen.filter((it) => it.id !== project.projectId));
  };

  return (
    <SectionCard
      title={isEditing ? akMT('selectProject') : akMT('selectedProject')}
      testAttribute="service-account-projects"
      headerColor={isEditing ? 'primary' : 'default'}
      headerAction={
        !isEditing && (
          <EditControl
            label={`${akMT('edit')} ${akMT('selectedProject')}`}
            onEdit={onEdit}
            testAttribute="service-account-projects-edit"
          />
        )
      }
      footerAction={
        isEditing && (
          <EditFooter
            isSaving={save.isPending}
            onSave={() => save.mutate()}
            onCancel={close}
            testAttribute="service-account-projects"
          />
        )
      }
    >
      {isEditing ? (
        <div className="flex flex-col">
          <AkLabel htmlFor="project-access" className="text-lg font-bold">
            {akMT('serviceAccountModule.projectAccess')}
          </AkLabel>

          <AkSelect
            value={String(allProjects)}
            onValueChange={(value) => setChosenAccess(value === 'true')}
          >
            <AkSelectTrigger
              id="project-access"
              className="mt-1 w-6/12 bg-background"
              data-test-service-account-project-access
            >
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent>
              <AkSelectItem value="true">{akMT('allProjects')}</AkSelectItem>

              <AkSelectItem value="false">
                {akMT('serviceAccountModule.forSpecificProjects')}
              </AkSelectItem>
            </AkSelectContent>
          </AkSelect>

          <Note>{akMT('serviceAccountModule.projectAccessDescription')}</Note>
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.75">
            <AkTypography tag="span" variant="subtitle1">
              {akMT('serviceAccountModule.projectAccess')}
            </AkTypography>

            <AkTooltip
              arrow
              side="right"
              title={akMT('serviceAccountModule.projectAccessDescription')}
            >
              <AkIcon
                name="material-symbols:info"
                className="size-4 text-foreground"
                aria-label={akMT('serviceAccountModule.projectAccessDescription')}
                data-test-service-account-project-access-info
              />
            </AkTooltip>
          </div>

          <AkTypography data-test-service-account-project-access-value>
            <AkMessageTranslate
              id="serviceAccountModule.selectedProjectAccess"
              values={{
                projectAccess: allProjects
                  ? akMT('allProjects')
                  : akMT('serviceAccountModule.forSpecificProjects'),
              }}
            />
          </AkTypography>
        </div>
      )}

      {mustSaveFirst && <Note>{akMT('serviceAccountModule.forceUpdateToManageProjectsNote')}</Note>}

      {!allProjects && (
        <SelectedProjectList
          projects={rows}
          totalCount={totalCount}
          isLoading={!isShowingChoice && onAccount.isPending}
          page={page}
          onPageChange={setPage}
          onAdd={isEditing ? () => setIsPickerOpen(true) : undefined}
          onRemove={isEditing ? takeOff : undefined}
        />
      )}

      <AddProjectDrawer
        isOpen={isPickerOpen}
        chosen={staged}
        onClose={() => setIsPickerOpen(false)}
        onAdd={(added) => setStaged((chosen) => [...chosen, ...added])}
      />

      <ConfirmDrawer
        isOpen={removing !== null}
        confirmText={akMT('remove')}
        isWorking={removeFromAccount.isPending}
        onConfirm={() => {
          if (removing?.project.onAccountId !== undefined) {
            removeFromAccount.mutate(removing.project.onAccountId);
          }
        }}
        onCancel={() => setRemoving(null)}
      >
        <AkTypography data-test-service-account-remove-project-question>
          <AkMessageTranslate
            id="serviceAccountModule.removeProjectConfirmText"
            values={{ projectName: removing?.packageName ?? '' }}
          />
        </AkTypography>
      </ConfirmDrawer>
    </SectionCard>
  );
}
