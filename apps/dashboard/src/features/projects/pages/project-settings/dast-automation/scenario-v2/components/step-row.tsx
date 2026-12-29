import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { DastAutomationService } from '@irene/api/services/dast-automation';
import { SCENARIO_STEP_ACTIONS } from '@irene/api/services/dast-automation/types';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';

import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

import { configForStep, type DraftStep } from '../utils/scenario-draft';
import { STEP_ACTION_CONFIGS } from '../utils/step-actions';
import { InputError } from './input-error';
import { OtpSourceCell } from './otp-source-cell';
import { OtpValueCell } from './otp-value-cell';
import { StepRowActions } from './step-row-actions';
import { StepValueCell } from './step-value-cell';
import type { StepValidationError } from '../utils/step-validation';

/**
 * What the row says about the action, empty where the action needs no saying more about.
 *
 * @param action - The action the step carries.
 */
function actionInfoOf(action: number) {
  if (action === SCENARIO_STEP_ACTIONS.ENTER_TEXT) {
    return akMT('dastAutomation.enterInputTypeInfo');
  }

  if (action === SCENARIO_STEP_ACTIONS.FETCH_OTP) {
    return akMT('dastAutomation.fetchOtpInfo');
  }

  return '';
}

interface StepRowProps {
  projectId: string;
  scenarioId: number;
  platform: number | null | undefined;
  step: DraftStep;
  index: number;
  error: StepValidationError | undefined;
  isEdited: boolean;
  deleteReason: string;
  isDragged: boolean;
  isDropTarget: boolean;
  isReadOnly?: boolean;
  isActiveSample?: boolean;
  onChange: (change: Partial<DraftStep>) => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDragOver: () => void;
  onDragLeave: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
}

/**
 * One step of a scenario: what it does, what it acts on, and what it is given.
 *
 * The row is dragged by its handle to change the order steps are replayed in.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenarioId - The scenario the step belongs to.
 * @param props.platform - The project's platform, which decides the OTP apps on offer.
 * @param props.step - The step to draw.
 * @param props.index - Where the step sits, counted from zero.
 * @param props.error - What is wrong with the step, by field.
 * @param props.isEdited - Whether the step has changes that were never saved.
 * @param props.deleteReason - Why removal is withheld; an empty string allows it.
 * @param props.onChange - Saves a change to the step.
 * @param props.onDelete - Removes the step.
 * @param props.isDragged - Whether this row is the one being moved.
 * @param props.isDropTarget - Whether this row is where the moved one would land.
 * @param props.onDragStart - Starts a reorder from this row.
 * @param props.onDragOver - Marks this row as where the dragged one would land.
 * @param props.onDragLeave - Unmarks this row as where the dragged one would land.
 * @param props.onDragEnd - Ends the reorder, whether or not it landed.
 * @param props.onDrop - Finishes a reorder at this row.
 * @param props.isReadOnly - Draws the row as an example, which is looked at rather than edited.
 * @param props.isActiveSample - Whether this example row is the one shown with its controls out.
 */
export function StepRow({
  projectId,
  scenarioId,
  platform,
  step,
  index,
  error,
  isEdited,
  deleteReason,
  isDragged,
  isDropTarget,
  isReadOnly = false,
  isActiveSample = false,
  onChange,
  onDelete,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDragEnd,
  onDrop,
}: Readonly<StepRowProps>) {
  const queryClient = useQueryClient();

  const config = configForStep(step);
  const isFetchOtp = step.action === SCENARIO_STEP_ACTIONS.FETCH_OTP;

  /*
    Held against the action it was made under, so moving the step to another
    action and back starts from nothing chosen rather than from the last pick.
  */
  const [otpPick, setOtpPick] = useState({ action: step.action, picksOtherApp: false });
  const picksOtherApp = otpPick.action === step.action && otpPick.picksOtherApp;
  const info = actionInfoOf(step.action);

  const isSecureText =
    config?.valueKind === 'secure-text' ||
    (isFetchOtp && step.metadata?.source === 'authenticator_key');

  const identifierError = error?.identifier ?? '';
  const valueError = error?.value ?? '';

  const mask = useMutation({
    mutationFn: () => DastAutomationService.maskScenarioStep(projectId, scenarioId, step.id ?? ''),

    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.stepMaskedSuccessfully'));

      void queryClient.invalidateQueries({
        queryKey: dastAutomationKeys.scenarioDetail(projectId, scenarioId),
      });
    },

    onError: (error_) => akNotify.error(getApiErrorMessage(error_) ?? akMT('somethingWentWrong')),
  });

  return (
    <div
      className={cn(
        `
          group relative grid min-h-12.5 grid-cols-[32px_48px_220px_1fr_1fr] items-center gap-x-7
          border-t border-b border-divider-subtle bg-background py-1.75 pr-19 pl-3
        `,
        isReadOnly ? 'cursor-default' : 'cursor-pointer hover:bg-neutral-100 hover:shadow-12',
        isActiveSample && 'bg-neutral-100 shadow-12',
        /*
          Every field in the row is one height and flat, and carries no padding
          of its own, so a masked value sits on the middle of the field rather
          than on the middle of what the padding leaves.
        */
        `
          **:data-[slot=input-field]:h-7.5 **:data-[slot=input-field]:shadow-none
          **:data-[slot=input]:py-0
        `,
        isDragged && 'opacity-40',
        isDropTarget && 'border-t-2 border-t-primary'
      )}
      onDragOver={(event) => {
        event.preventDefault();
        onDragOver();
      }}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      data-sample-active={isActiveSample || undefined}
      data-test-scenario-v2-step-row
    >
      <span
        draggable={!isReadOnly}
        className={cn('flex justify-center', isReadOnly ? 'cursor-default' : 'cursor-grab')}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        data-test-scenario-v2-step-handle
      >
        <AkIcon name="material-symbols:drag-indicator" size="medium" />
      </span>

      <AkTypography variant="body2" data-test-scenario-v2-step-order>
        {`#${index + 1}`}
      </AkTypography>

      <div className="relative w-full">
        <AkSelect
          value={String(step.action)}
          onValueChange={(value) => onChange({ action: Number(value) })}
        >
          <AkSelectTrigger
            size="sm"
            className={cn(
              'w-full border-divider data-[size=sm]:h-7.5 group-hover:bg-background',
              info !== '' && '**:data-[slot=select-icon]:hidden'
            )}
            data-test-scenario-v2-step-action
          >
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent>
            {STEP_ACTION_CONFIGS.map((option) => (
              <AkSelectItem key={option.action} value={String(option.action)}>
                <span className="flex items-center gap-1.75">
                  <AkIcon name={option.icon} size="small" />

                  <AkTypography tag="span" variant="body2">
                    {akMT(option.label)}
                  </AkTypography>
                </span>
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>

        {info !== '' && (
          <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center">
            <AkTooltip
              arrow
              side="top"
              title={
                <AkTypography variant="body2" color="inherit" className="max-w-75">
                  {info}
                </AkTypography>
              }
            >
              <AkIcon
                name="material-symbols:info"
                className="shrink-0 text-neutral-300"
                data-test-scenario-v2-step-info
              />
            </AkTooltip>
          </span>
        )}
      </div>

      {isFetchOtp ? (
        <OtpSourceCell
          step={step}
          platform={platform}
          error={valueError}
          picksOtherApp={picksOtherApp}
          onChange={onChange}
          onPicksOtherApp={(picks) => setOtpPick({ action: step.action, picksOtherApp: picks })}
        />
      ) : (
        <InputError message={identifierError}>
          <AkInput
            value={step.identifier}
            placeholder={akMT('dastAutomation.stepPlaceholders.text')}
            aria-label={akMT('dastAutomation.tableHeaders.onButtonField')}
            hasError={identifierError !== ''}
            onChange={(event) => onChange({ identifier: event.target.value })}
            data-test-scenario-v2-step-identifier
          />
        </InputError>
      )}

      {isFetchOtp ? (
        <OtpValueCell
          step={step}
          platform={platform}
          error={valueError}
          picksOtherApp={picksOtherApp}
          onChange={onChange}
        />
      ) : (
        <StepValueCell step={step} config={config} error={valueError} onChange={onChange} />
      )}

      {(!isReadOnly || isActiveSample) && (
        <StepRowActions
          step={step}
          isSecureText={isSecureText}
          isEdited={isEdited}
          isMasking={mask.isPending}
          deleteReason={deleteReason}
          onMask={() => mask.mutate()}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}
