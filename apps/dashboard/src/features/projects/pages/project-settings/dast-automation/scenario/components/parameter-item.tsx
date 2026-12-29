import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { DastAutomationService, type ApiScanParameter } from '@irene/api/services/dast-automation';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';

import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

import { ParameterDeleteModal } from './parameter-delete-modal';
import { ParameterMaskModal } from './parameter-mask-modal';

interface ParameterItemProps {
  scenarioId: number | string;
  scenarioName: string;
  parameter: ApiScanParameter;
}

/**
 * One parameter of a scenario, with its value editable in place.
 *
 * A masked value is never shown: editing one starts from an empty field, and
 * the mask cannot be lifted once it is set.
 *
 * @param props.scenarioId - The scenario the parameter belongs to.
 * @param props.scenarioName - The scenario's name, which the removal names.
 * @param props.parameter - The parameter to draw.
 */
export function ParameterItem({
  scenarioId,
  scenarioName,
  parameter,
}: Readonly<ParameterItemProps>) {
  const queryClient = useQueryClient();

  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(parameter.value);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isMaskOpen, setIsMaskOpen] = useState(false);

  const reloadScanParameters = () =>
    queryClient.invalidateQueries({ queryKey: dastAutomationKeys.scanParameters(scenarioId) });

  const saveParameter = useMutation({
    mutationFn: (data: { value: string; isSecure: boolean }) =>
      DastAutomationService.updateScanParameter(scenarioId, parameter.id, {
        name: parameter.name,
        value: data.value,
        is_secure: data.isSecure,
      }),

    onSuccess: () => {
      setIsEditing(false);
      setIsMaskOpen(false);

      akNotify.success(akMT('dastAutomation.paramEditSuccess'));
      void reloadScanParameters();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  const removeScanParemeter = useMutation({
    mutationFn: () => DastAutomationService.deleteScanParameter(scenarioId, parameter.id),

    onSuccess: () => {
      setIsDeleteOpen(false);

      akNotify.success(akMT('dastAutomation.paramDeleteSuccess'));
      void reloadScanParameters();
    },

    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong')),
  });

  // Opens the field for typing, emptying a masked value, which is never shown.
  const startEditing = () => {
    setIsEditing(true);

    if (parameter.is_secure) {
      setValue('');
    }
  };

  // Leaves edit mode when nothing was typed, putting the stored value back when the field was emptied.
  const stopEditingWhenUnchanged = () => {
    if (value === parameter.value || value === '') {
      setIsEditing(false);
    }

    if (value === '') {
      setValue(parameter.value);
    }
  };

  // Discards what was typed and puts the stored value back.
  const cancelEditing = () => {
    setValue(parameter.value);
    setIsEditing(false);
  };

  return (
    <div
      className="
        group grid min-h-15 w-full min-w-200 grid-cols-[260px_260px_80px_1fr] content-center
        items-center gap-x-7.5 border-b border-divider bg-background px-5.25 py-3.5
      "
      data-test-scenario-parameter-item
    >
      <AkTypography className="px-2" data-test-scenario-parameter-item-name>
        {parameter.name}
      </AkTypography>

      {/* The tooltip is hidden rather than taken away, because switching it off
          while the field has focus would rebuild the field and lose that focus. */}
      <AkTooltip
        arrow
        side="left"
        title={akMT('dastAutomation.clickToEdit')}
        className={isEditing ? 'hidden' : undefined}
      >
        <AkInput
          id={`parameter-${parameter.id}`}
          type={!isEditing && parameter.is_secure ? 'password' : 'text'}
          value={value}
          autoComplete="new-password"
          disabled={saveParameter.isPending}
          aria-label={parameter.name}
          onChange={(event) => setValue(event.target.value)}
          onFocus={startEditing}
          onBlur={stopEditingWhenUnchanged}
          wrapperClassName={cn(
            `
              **:data-[slot=input-field]:border-0 **:data-[slot=input-field]:bg-transparent
              **:data-[slot=input-field]:shadow-none
              **:data-[slot=input-adornment]:pr-1.75
              focus-within:**:data-[slot=input-field]:ring-2
              focus-within:**:data-[slot=input-field]:ring-border
              focus-within:**:data-[slot=input-field]:ring-inset
            `,
            isEditing && '**:data-[slot=input-field]:bg-neutral-100'
          )}

          rightAdornment={
            <MaskAdornment
              isSecure={parameter.is_secure}
              isEditing={isEditing}
              isSaving={saveParameter.isPending}
              onMask={() => setIsMaskOpen(true)}
            />
          }
          data-test-scenario-parameter-item-value
        />
      </AkTooltip>

      <div className="flex justify-center gap-1">
        {isEditing && (
          <AkIconButton
            variant="outlined"
            size="small"
            disabled={saveParameter.isPending}
            aria-label={akMT('cancel')}
            onClick={cancelEditing}
            data-test-scenario-parameter-item-cancel
          >
            <AkIcon name="material-symbols:close" color="error" />
          </AkIconButton>
        )}

        {isEditing && (
          <AkIconButton
            variant="outlined"
            size="small"
            disabled={saveParameter.isPending}
            aria-label={akMT('save')}
            onClick={() => saveParameter.mutate({ value, isSecure: parameter.is_secure })}
            data-test-scenario-parameter-item-save
          >
            <AkIcon name="material-symbols:done" color="success" />
          </AkIconButton>
        )}
      </div>

      <div className="flex w-full justify-end">
        <AkIconButton
          className="hidden w-fit group-hover:flex"
          aria-label={akMT('delete')}
          onClick={() => setIsDeleteOpen(true)}
          data-test-scenario-parameter-item-delete
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      </div>

      <ParameterDeleteModal
        open={isDeleteOpen}
        scenarioName={scenarioName}
        parameter={parameter}
        deleting={removeScanParemeter.isPending}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => removeScanParemeter.mutate()}
      />

      <ParameterMaskModal
        open={isMaskOpen}
        saving={saveParameter.isPending}
        onClose={() => setIsMaskOpen(false)}
        onConfirm={() => saveParameter.mutate({ value: parameter.value, isSecure: true })}
      />
    </div>
  );
}

interface MaskAdornmentProps {
  isSecure: boolean;
  isEditing: boolean;
  isSaving: boolean;
  onMask: () => void;
}

/**
 * What sits at the right edge of the value field: the save in flight, or the
 * lock that masks the value.
 *
 * The lock is shown only while the row is hovered or edited, and a value that
 * is already masked cannot be unmasked.
 *
 * @param props.isSecure - Whether the value is already masked.
 * @param props.isEditing - Whether the field is open for typing.
 * @param props.isSaving - Whether a save is in flight.
 * @param props.onMask - Called to mask the value.
 */
function MaskAdornment({ isSecure, isEditing, isSaving, onMask }: Readonly<MaskAdornmentProps>) {
  if (isSaving) {
    return <AkSpinner className="size-4" />;
  }

  return (
    <AkTooltip
      arrow
      side="top"
      disabled={!isSecure}
      title={akMT('dastAutomation.unmaskNotAllowed')}
    >
      <AkIcon
        name={isSecure ? 'material-symbols:lock' : 'material-symbols:lock-open-outline'}
        size="17px"
        className={cn(
          isEditing ? 'block' : 'hidden group-hover:block',
          isSecure ? 'cursor-not-allowed' : 'cursor-pointer'
        )}
        onClick={() => !isSecure && onMask()}
        data-test-scenario-parameter-item-secure
      />
    </AkTooltip>
  );
}
