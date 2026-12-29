import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Fragment, useState, type MouseEvent } from 'react';
import { useForm } from 'react-hook-form';

import {
  DastAutomationService,
  SCENARIO_TYPES,
  type ApiScenario,
} from '@irene/api/services/dast-automation';

import {
  AkModal,
  AkModalBody,
  AkModalContent,
  AkModalFooter,
  AkModalHeader,
} from '@irene/ui/ak-modal';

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

interface EditScenarioButtonProps {
  projectId: number | string;
  scenario: ApiScenario;
  queryKey: readonly unknown[];
}

/**
 * Renames one second-generation scenario.
 *
 * The login scenario is the system's own, so the control is disabled for it and
 * says why rather than going quiet.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenario - The scenario to rename.
 * @param props.queryKey - The list the scenario is read from, re-read once the name is saved.
 */
export function EditScenarioButton({
  projectId,
  scenario,
  queryKey,
}: Readonly<EditScenarioButtonProps>) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const renameScenarioForm = useForm<RenameScenarioSchema>({
    resolver: zodResolver(buildRenameScenarioSchema()),
    defaultValues: { name: scenario.name },
    mode: 'onChange',
  });

  const isDefaultScenario = scenario.type === SCENARIO_TYPES.LOGIN;

  const save = useMutation({
    mutationFn: (name: string) =>
      DastAutomationService.updateScenario(projectId, scenario.id, {
        name: name.trim(),
        description: scenario.description,
        is_active: scenario.is_active,
      }),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioUpdated'));
      setIsOpen(false);
      void queryClient.invalidateQueries({ queryKey });
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  // The row navigates on click, so the control keeps its own.
  const openRenameModal = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    renameScenarioForm.reset({ name: scenario.name });
    setIsOpen(true);
  };

  return (
    <Fragment>
      <AkTooltip
        arrow
        disabled={!isDefaultScenario}
        title={akMT('dastAutomation.editDefaultScenarioInfo')}
      >
        <AkIconButton
          className="mr-1.5"
          disabled={isDefaultScenario}
          onClick={openRenameModal}
          aria-label={akMT('dastAutomation.editScenario')}
          data-test-dast-automation-scenario-edit
        >
          <AkIcon name="material-symbols:edit" />
        </AkIconButton>
      </AkTooltip>

      <AkModal open={isOpen} onOpenChange={(next) => !next && setIsOpen(false)}>
        <AkModalContent aria-describedby={undefined} data-test-dast-automation-edit-scenario>
          <AkModalHeader title={akMT('dastAutomation.editScenario')} closeLabel={akMT('close')} />

          <AkFormProvider {...renameScenarioForm}>
            <form
              noValidate
              onSubmit={renameScenarioForm.handleSubmit(({ name }) => save.mutate(name))}
            >
              <AkModalBody noGutter className="min-w-105 p-5.25">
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
                    data-test-dast-automation-edit-scenario-name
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
                    disabled={save.isPending}
                    onClick={() => setIsOpen(false)}
                    data-test-dast-automation-edit-scenario-cancel
                  >
                    {akMT('cancel')}
                  </AkButton>

                  <AkButton
                    type="submit"
                    loading={save.isPending}
                    disabled={
                      !renameScenarioForm.formState.isDirty ||
                      !renameScenarioForm.formState.isValid ||
                      save.isPending
                    }
                    data-test-dast-automation-edit-scenario-save
                  >
                    {akMT('save')}
                  </AkButton>
                </div>
              </AkModalFooter>
            </form>
          </AkFormProvider>
        </AkModalContent>
      </AkModal>
    </Fragment>
  );
}
