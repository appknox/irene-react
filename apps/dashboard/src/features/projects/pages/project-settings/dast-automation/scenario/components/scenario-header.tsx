import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  DastAutomationService,
  type ApiScanParameterGroup,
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
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { ScenarioStatusToggle } from '@/features/projects/pages/project-settings/dast-automation/components/scenario-status-toggle';
import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

interface ScenarioHeaderProps {
  projectId: number | string;
  scenario: ApiScanParameterGroup;
  onDeleted: () => void;
}

/**
 * Names the open scenario, switches it on, and removes it.
 *
 * A default scenario cannot be removed, so the control is disabled and says
 * why rather than going quiet.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenario - The open scenario.
 * @param props.onDeleted - Called once the scenario is gone, to leave the screen.
 */
export function ScenarioHeader({ projectId, scenario, onDeleted }: Readonly<ScenarioHeaderProps>) {
  const queryClient = useQueryClient();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const remove = useMutation({
    mutationFn: () => DastAutomationService.deleteScanParameterGroup(projectId, scenario.id),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scenarioDeleted', { scenarioName: scenario.name }));

      void queryClient.invalidateQueries({
        queryKey: dastAutomationKeys.scanParameterGroups(projectId),
      });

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
      data-test-scenario-header
    >
      <div className="flex w-full items-center justify-start gap-10.5">
        <div className="flex flex-col gap-1.75" data-test-scenario-header-name>
          <AkTypography variant="body1" color="textSecondary" fontWeight="medium">
            {akMT('scenario')}
          </AkTypography>

          <AkTypography variant="body1" color="textPrimary" fontWeight="medium" noWrap>
            {scenario.name}
          </AkTypography>
        </div>

        <div className="flex w-full flex-col items-start gap-2.5" data-test-scenario-header-status>
          <AkTypography variant="body1" color="textSecondary" fontWeight="medium">
            {akMT('enabled')}
          </AkTypography>

          <ScenarioStatusToggle
            name={scenario.name}
            isActive={scenario.is_active}
            queryKey={dastAutomationKeys.scanParameterGroup(scenario.id)}
            onSave={(isActive) =>
              DastAutomationService.updateScanParameterGroup(projectId, scenario.id, {
                name: scenario.name,
                description: scenario.description,
                is_active: isActive,
              })
            }
          />
        </div>
      </div>

      <AkTooltip
        arrow
        side="left"
        disabled={!scenario.is_default}
        title={akMT('dastAutomation.deleteDefaultScenarioInfo')}
      >
        <AkIconButton
          disabled={scenario.is_default}
          aria-label={akMT('delete')}
          onClick={() => setIsDeleteOpen(true)}
          data-test-scenario-header-delete
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      </AkTooltip>

      <AkModal open={isDeleteOpen} onOpenChange={(next) => !next && setIsDeleteOpen(false)}>
        <AkModalContent aria-describedby={undefined} data-test-scenario-delete>
          <AkModalHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

          <AkModalBody noGutter className="flex max-w-105 flex-col gap-3.5 p-5.25 pr-10.5">
            <AkTypography data-test-scenario-delete-text>
              {akMT('dastAutomation.scenarioDeleteConfirm', { scenarioName: scenario.name })}
            </AkTypography>
          </AkModalBody>

          <AkModalFooter className="flex-col p-0">
            <AkDivider />

            <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
              <AkButton
                variant="outlined"
                color="neutral"
                disabled={remove.isPending}
                onClick={() => setIsDeleteOpen(false)}
                data-test-scenario-delete-cancel
              >
                {akMT('cancel')}
              </AkButton>

              <AkButton
                loading={remove.isPending}
                onClick={() => remove.mutate()}
                data-test-scenario-delete-confirm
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
