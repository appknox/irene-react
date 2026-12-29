import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { useForm } from 'react-hook-form';

import {
  AkModal,
  AkModalBody,
  AkModalContent,
  AkModalFooter,
  AkModalHeader,
} from '@irene/ui/ak-modal';

import { DastAutomationService, type ApiScenarioDetail } from '@irene/api/services/dast-automation';
import { SCENARIO_TYPES } from '@irene/api/services/dast-automation/types';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  buildRenameScenarioSchema,
  RenameScenarioFormField,
  type RenameScenarioSchema,
} from '@/features/projects/pages/project-settings/dast-automation/schemas/scenario';

import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

import { ScenarioStatusToggle } from '../../components/scenario-status-toggle';
import { LoginSampleDrawer } from './login-sample-drawer';

interface ScenarioV2HeaderProps {
  projectId: string;
  scenarioData: ApiScenarioDetail;
  onDeleted: () => void;
}

/**
 * Names the open scenario, switches it on, renames it, and deletes it.
 *
 * The login scenario is the system's own: it cannot be renamed or deleted, and
 * carries a worked example in its place.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.detail - The scenario as the server holds it.
 * @param props.onDeleted - Called once the scenario is gone, to leave the screen.
 */
export function ScenarioV2Header({
  projectId,
  scenarioData,
  onDeleted,
}: Readonly<ScenarioV2HeaderProps>) {
  const queryClient = useQueryClient();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const renameScenarioForm = useForm<RenameScenarioSchema>({
    resolver: zodResolver(buildRenameScenarioSchema()),
    defaultValues: { name: scenarioData.name },
    mode: 'onChange',
  });

  const isLoginScenario = scenarioData.type === SCENARIO_TYPES.LOGIN;

  const reloadScenarioData = () =>
    queryClient.invalidateQueries({
      queryKey: dastAutomationKeys.scenarioDetail(projectId, scenarioData.id),
    });

  const renameScenario = useMutation({
    mutationFn: (name: string) =>
      DastAutomationService.updateScenario(projectId, scenarioData.id, {
        name: name.trim(),
        description: scenarioData.description,
        is_active: scenarioData.is_active,
      }),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioUpdated'));
      setIsEditOpen(false);

      void reloadScenarioData();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  const deleteScenario = useMutation({
    mutationFn: () => DastAutomationService.deleteScenario(projectId, scenarioData.id),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioDeleted', { scenarioName: scenarioData.name }));
      void queryClient.invalidateQueries({ queryKey: dastAutomationKeys.scenarios(projectId) });
      onDeleted();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  return (
    <header
      className="
        flex w-full items-center justify-between rounded-xs border border-border bg-background
        px-5.25 py-3.5 shadow-8
      "
      data-test-scenario-v2-header
    >
      <div className="flex items-center justify-start gap-10.5">
        <div className="flex flex-col gap-1.75" data-test-scenario-v2-header-name>
          <AkTypography variant="body1" color="textSecondary" fontWeight="medium">
            {akMT('scenario')}
          </AkTypography>

          <AkTypography variant="body1" color="textPrimary" fontWeight="medium" noWrap>
            {scenarioData.name}
          </AkTypography>
        </div>

        <div
          className="flex w-full flex-col items-start gap-2.5"
          data-test-scenario-v2-header-status
        >
          <AkTypography variant="body1" color="textSecondary" fontWeight="medium">
            {akMT('status')}
          </AkTypography>

          <ScenarioStatusToggle
            name={scenarioData.name}
            isActive={scenarioData.is_active}
            queryKey={dastAutomationKeys.scenarioDetail(projectId, scenarioData.id)}
            onSave={(isActive) =>
              DastAutomationService.updateScenario(projectId, scenarioData.id, {
                name: scenarioData.name,
                description: scenarioData.description,
                is_active: isActive,
              })
            }
          />
        </div>
      </div>

      <div className="flex items-center">
        {isLoginScenario && (
          <Fragment>
            <LoginSampleDrawer projectId={projectId} scenarioId={scenarioData.id} />

            <AkDivider
              direction="vertical"
              color="dark"
              className="mx-2.75 h-5"
              data-test-scenario-v2-header-divider
            />
          </Fragment>
        )}

        <AkTooltip
          arrow
          side="top"
          disabled={!isLoginScenario}
          title={akMT('dastAutomation.editDefaultScenarioInfo')}
        >
          <AkIconButton
            disabled={isLoginScenario}
            aria-label={akMT('dastAutomation.editScenario')}
            onClick={() => {
              renameScenarioForm.reset({ name: scenarioData.name });
              setIsEditOpen(true);
            }}
            data-test-scenario-v2-edit
          >
            <AkIcon name="material-symbols:edit" />
          </AkIconButton>
        </AkTooltip>

        {!isLoginScenario && (
          <Fragment>
            <AkDivider
              direction="vertical"
              color="dark"
              className="mx-2.75 h-5"
              data-test-scenario-v2-header-divider
            />

            <AkIconButton
              aria-label={akMT('delete')}
              onClick={() => setIsDeleteOpen(true)}
              data-test-scenario-v2-delete
            >
              <AkIcon name="material-symbols:delete" />
            </AkIconButton>
          </Fragment>
        )}
      </div>

      <AkModal open={isEditOpen} onOpenChange={(next) => !next && setIsEditOpen(false)}>
        <AkModalContent aria-describedby={undefined} data-test-scenario-v2-edit-modal>
          <AkModalHeader title={akMT('dastAutomation.editScenario')} closeLabel={akMT('close')} />

          <AkFormProvider {...renameScenarioForm}>
            <form
              noValidate
              onSubmit={renameScenarioForm.handleSubmit(({ name }) => renameScenario.mutate(name))}
            >
              <AkModalBody noGutter className="min-w-105 p-5.25 pr-10.5">
                <RenameScenarioFormField
                  name="name"
                  className="w-full flex-row items-center gap-7"
                  label={
                    <AkTypography tag="span" color="neutral" className="min-w-18.75">
                      {akMT('scenario')}
                    </AkTypography>
                  }
                >
                  <AkInput
                    placeholder={akMT('dastAutomation.enterScenarioName')}
                    data-test-scenario-v2-edit-name
                  />
                </RenameScenarioFormField>
              </AkModalBody>

              <AkModalFooter className="flex-col p-0">
                <AkDivider />

                <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
                  <AkButton
                    type="button"
                    variant="outlined"
                    color="neutral"
                    disabled={renameScenario.isPending}
                    onClick={() => setIsEditOpen(false)}
                    data-test-scenario-v2-edit-cancel
                  >
                    {akMT('cancel')}
                  </AkButton>

                  <AkButton
                    type="submit"
                    loading={renameScenario.isPending}
                    disabled={
                      !renameScenarioForm.formState.isDirty ||
                      !renameScenarioForm.formState.isValid ||
                      renameScenario.isPending
                    }
                    data-test-scenario-v2-edit-save
                  >
                    {akMT('save')}
                  </AkButton>
                </div>
              </AkModalFooter>
            </form>
          </AkFormProvider>
        </AkModalContent>
      </AkModal>

      <AkModal open={isDeleteOpen} onOpenChange={(next) => !next && setIsDeleteOpen(false)}>
        <AkModalContent aria-describedby={undefined} data-test-scenario-v2-delete-modal>
          <AkModalHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

          <AkModalBody noGutter className="flex max-w-105 flex-col gap-3.5 p-5.25 pr-10.5">
            <AkTypography data-test-scenario-v2-delete-text>
              {akMT('dastAutomation.scenarioDeleteConfirm', { scenarioName: scenarioData.name })}
            </AkTypography>
          </AkModalBody>

          <AkModalFooter className="flex-col p-0">
            <AkDivider />

            <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
              <AkButton
                variant="outlined"
                color="neutral"
                disabled={deleteScenario.isPending}
                onClick={() => setIsDeleteOpen(false)}
                data-test-scenario-v2-delete-cancel
              >
                {akMT('cancel')}
              </AkButton>

              <AkButton
                loading={deleteScenario.isPending}
                onClick={() => deleteScenario.mutate()}
                data-test-scenario-v2-delete-confirm
              >
                {akMT('yesDelete')}
              </AkButton>
            </div>
          </AkModalFooter>
        </AkModalContent>
      </AkModal>
    </header>
  );
}
