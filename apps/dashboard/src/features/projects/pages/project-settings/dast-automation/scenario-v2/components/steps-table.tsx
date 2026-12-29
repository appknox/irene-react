import { useState } from 'react';

import {
  AkModal,
  AkModalBody,
  AkModalContent,
  AkModalFooter,
  AkModalHeader,
} from '@irene/ui/ak-modal';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import {
  buildActionChange,
  buildStep,
  MAX_LOGIN_ROLES,
  MAX_STEPS,
  renumberSteps,
  type DraftRole,
  type DraftStep,
} from '../utils/scenario-draft';

import { configForAction, type StepActionConfig } from '../utils/step-actions';
import { AddStepsPopover } from './add-steps-popover';
import { StepRow } from './step-row';
import type { StepValidationError } from '../utils/step-validation';

interface StepsTableProps {
  projectId: string;
  scenarioId: number;
  platform: number | null | undefined;
  role?: DraftRole;
  steps: DraftStep[];
  errors: Map<string, StepValidationError>;
  editedKeys: Set<string>;
  isFirstRole?: boolean;
  isLastRole?: boolean;
  canAddRole?: boolean;
  deleteReason: string;
  isReadOnly?: boolean;
  activeSampleIndex?: number;
  onStepsChange: (steps: DraftStep[]) => void;
  onRename?: (name: string) => void;
  onRemoveRole?: () => Promise<void> | void;
  isRemovingRole?: boolean;
  onAddRole?: () => void;
  onClearError: (key: string, field?: 'identifier' | 'value') => void;
}

/**
 * One role's steps, or a scenario's own, in the order they are replayed.
 *
 * A role is named above its steps, and the last role carries the control that
 * adds another, because a login scenario reads as one list of roles.
 *
 * @param props.projectId - The project the scenario belongs to.
 * @param props.scenarioId - The scenario these steps belong to.
 * @param props.platform - The project's platform, which decides the OTP apps on offer.
 * @param props.role - The role these steps belong to, or nothing for a scenario's own.
 * @param props.steps - The steps to draw.
 * @param props.errors - What is wrong with each step, by its handle.
 * @param props.editedKeys - The steps that have changes that were never saved.
 * @param props.isFirstRole - Whether this is the first role, which is given a wider gutter.
 * @param props.isLastRole - Whether this is the last role, which offers to add another.
 * @param props.canAddRole - Whether another role may be added.
 * @param props.deleteReason - Why a last remaining step may not be removed.
 * @param props.onStepsChange - Saves the whole list back.
 * @param props.onRename - Renames the role.
 * @param props.onRemoveRole - Removes the role and its steps, which is written as it is confirmed.
 * @param props.isRemovingRole - Whether that removal is in flight.
 * @param props.onAddRole - Adds another role.
 * @param props.onClearError - Forgets what was wrong with one field.
 * @param props.isReadOnly - Draws the table as an example, which is looked at rather than edited.
 * @param props.activeSampleIndex - Which example row is shown with its controls out.
 */
export function StepsTable({
  projectId,
  scenarioId,
  platform,
  role,
  steps,
  errors,
  editedKeys,
  isFirstRole,
  isLastRole,
  canAddRole,
  deleteReason,
  isReadOnly = false,
  activeSampleIndex,
  onStepsChange,
  onRename,
  onRemoveRole,
  isRemovingRole,
  onAddRole,
  onClearError,
}: Readonly<StepsTableProps>) {
  const [editedName, setEditedName] = useState<string | null>(null);
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false);

  // The role is removed from the modal, so the modal closes on the write rather than ahead of it.
  const confirmRemoveRole = async () => {
    await onRemoveRole?.();

    setIsConfirmingRemoval(false);
  };

  // Keeps the typed name when it is not blank, and closes the field either way.
  const saveRoleName = () => {
    const trimmed = editedName?.trim() ?? '';

    if (trimmed) {
      onRename?.(trimmed);
    }

    setEditedName(null);
  };

  // Appends a step for the picked action, numbered after the ones already there.
  const addStep = (config: StepActionConfig) => {
    onStepsChange([...steps, buildStep(config, role?.key ?? null, steps)]);
  };

  // Drops a step and the error against it, renumbering what is left.
  const removeStep = (key: string) => {
    onClearError(key);
    onStepsChange(renumberSteps(steps.filter((step) => step.key !== key)));
  };

  // Moves the dragged step to the position it was dropped on and renumbers the list.
  const dropOn = (key: string) => {
    if (draggedKey === null || draggedKey === key) {
      return;
    }

    const from = steps.findIndex((step) => step.key === draggedKey);
    const to = steps.findIndex((step) => step.key === key);
    const next = [...steps];
    const [moved] = next.splice(from, 1);

    if (moved) {
      next.splice(to, 0, moved);
    }

    setDraggedKey(null);
    setDropTargetKey(null);
    onStepsChange(renumberSteps(next));
  };

  // Applies an edit to one step, resetting the row on an action change and clearing settled errors.
  const changeStep = (step: DraftStep, change: Partial<DraftStep>) => {
    const config = change.action === undefined ? undefined : configForAction(change.action);

    if (config && config.action !== step.action) {
      onClearError(step.key);

      const reset = buildActionChange(step, config, steps);

      onStepsChange(
        steps.map((other) => (other.key === step.key ? { ...other, ...reset } : other))
      );

      return;
    }

    if ('identifier' in change) {
      onClearError(step.key, 'identifier');
    }

    if ('value' in change || 'metadata' in change) {
      onClearError(step.key, 'value');
    }

    onStepsChange(steps.map((other) => (other.key === step.key ? { ...other, ...change } : other)));
  };

  return (
    <div
      className={cn(
        'flex w-full flex-col border border-border bg-background py-5.25 shadow-8',
        isFirstRole ? 'px-7' : 'px-5.25',
        isReadOnly && 'pointer-events-none select-none [&_button:disabled]:opacity-100'
      )}
      data-test-scenario-v2-steps-table
    >
      {role && (
        <div className="mb-3.5 flex h-9 w-full items-center justify-between">
          <div className="flex items-center gap-1.75">
            {editedName === null ? (
              <AkTypography tag="h4" variant="h5" fontWeight="bold" data-test-scenario-v2-role-name>
                {role.name}
              </AkTypography>
            ) : (
              <AkInput
                wrapperClassName="[&_[data-slot=input-field]]:h-7.5 [&_[data-slot=input]]:py-0"
                value={editedName}
                aria-label={akMT('newUserRole')}
                onChange={(event) => setEditedName(event.target.value)}
                data-test-scenario-v2-role-name-input
              />
            )}

            {editedName === null ? (
              <AkIconButton
                size="small"
                aria-label={akMT('edit')}
                onClick={() => setEditedName(role.name)}
                data-test-scenario-v2-role-rename
              >
                <AkIcon name="material-symbols:edit-outline" size="small" color="primary" />
              </AkIconButton>
            ) : (
              <div className="flex items-center gap-1">
                <AkIconButton
                  size="small"
                  variant="outlined"
                  aria-label={akMT('cancel')}
                  onClick={() => setEditedName(null)}
                  data-test-scenario-v2-role-rename-cancel
                >
                  <AkIcon name="material-symbols:close" size="small" color="error" />
                </AkIconButton>

                <AkIconButton
                  size="small"
                  variant="outlined"
                  aria-label={akMT('save')}
                  onClick={saveRoleName}
                  data-test-scenario-v2-role-rename-save
                >
                  <AkIcon name="material-symbols:check" size="small" color="success" />
                </AkIconButton>
              </div>
            )}
          </div>

          <AkIconButton
            size="small"
            aria-label={akMT('delete')}
            onClick={() => setIsConfirmingRemoval(true)}
            data-test-scenario-v2-role-delete
          >
            <AkIcon name="material-symbols:delete" size="small" />
          </AkIconButton>
        </div>
      )}

      {steps.length > 0 && (
        <div className="mb-5.25 w-full min-w-200 rounded-xs border border-border">
          <div
            className="
              grid h-10 grid-cols-[32px_48px_220px_1fr_1fr] items-center gap-x-7 rounded-t-xs border
              border-neutral-100 bg-neutral-100 pr-19 pl-3
            "
          >
            <span />

            <AkTypography variant="body2" fontWeight="medium">
              {akMT('order')}
            </AkTypography>

            <AkTypography variant="body2" fontWeight="medium">
              {akMT('action')}
            </AkTypography>

            <AkTypography variant="body2" fontWeight="medium">
              {akMT('dastAutomation.tableHeaders.onButtonField')}
            </AkTypography>

            <AkTypography variant="body2" fontWeight="medium">
              {akMT('dastAutomation.tableHeaders.inputOccurrenceValue')}
            </AkTypography>
          </div>

          {steps.map((step, index) => (
            <StepRow
              key={step.key}
              projectId={projectId}
              scenarioId={scenarioId}
              platform={platform}
              step={step}
              index={index}
              error={errors.get(step.key)}
              isEdited={editedKeys.has(step.key)}
              deleteReason={steps.length <= 1 ? deleteReason : ''}
              onChange={(change) => changeStep(step, change)}
              onDelete={() => removeStep(step.key)}
              isReadOnly={isReadOnly}
              isActiveSample={index === activeSampleIndex}
              isDragged={draggedKey === step.key}
              isDropTarget={dropTargetKey === step.key && draggedKey !== step.key}
              onDragStart={() => setDraggedKey(step.key)}
              onDragOver={() => setDropTargetKey(step.key)}
              onDragLeave={() => setDropTargetKey(null)}
              onDragEnd={() => {
                setDraggedKey(null);
                setDropTargetKey(null);
              }}
              onDrop={() => dropOn(step.key)}
            />
          ))}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <AddStepsPopover disabled={steps.length >= MAX_STEPS} onAdd={addStep} />

        {isLastRole && (
          <AkTooltip
            arrow
            side="top"
            disabled={canAddRole}
            title={akMT('dastAutomation.maxUserRolesReached', { maxRoles: MAX_LOGIN_ROLES })}
          >
            <AkButton
              variant="outlined"
              disabled={!canAddRole}
              className="
                h-7.5 min-w-22.5 rounded-sm border-dashed bg-primary/5 text-md
                disabled:not-data-loading:border-primary disabled:not-data-loading:text-primary
                disabled:opacity-50
              "
              leftIcon={<AkIcon name="material-symbols:add" size="small" color="primary" />}
              onClick={onAddRole}
              data-test-scenario-v2-add-role
            >
              {akMT('newUserRole')}
            </AkButton>
          </AkTooltip>
        )}
      </div>

      {role && (
        <AkModal open={isConfirmingRemoval} onOpenChange={setIsConfirmingRemoval}>
          <AkModalContent aria-describedby={undefined} data-test-scenario-v2-role-delete-modal>
            <AkModalHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

            <AkModalBody noGutter className="flex max-w-100 flex-col p-5.25 pr-10.5">
              <AkTypography data-test-scenario-v2-role-delete-text>
                {akMT('dastAutomation.roleDeleteConfirm', { roleName: role.name })}
              </AkTypography>
            </AkModalBody>

            <AkModalFooter className="flex-col p-0">
              <AkDivider />

              <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
                <AkButton
                  variant="outlined"
                  color="neutral"
                  disabled={isRemovingRole}
                  onClick={() => setIsConfirmingRemoval(false)}
                  data-test-scenario-v2-role-delete-cancel
                >
                  {akMT('cancel')}
                </AkButton>

                <AkButton
                  loading={isRemovingRole}
                  onClick={() => void confirmRemoveRole()}
                  data-test-scenario-v2-role-delete-confirm
                >
                  {akMT('delete')}
                </AkButton>
              </div>
            </AkModalFooter>
          </AkModalContent>
        </AkModal>
      )}
    </div>
  );
}
