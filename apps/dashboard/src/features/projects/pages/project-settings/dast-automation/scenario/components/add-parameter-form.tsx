import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { type ComponentProps } from 'react';

import { DastAutomationService } from '@irene/api/services/dast-automation';
import { getApiFieldErrors } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  buildAddParameterSchema,
  type AddParameterSchema,
} from '@/features/projects/pages/project-settings/dast-automation/schemas/parameter';

import { dastAutomationKeys } from '@/features/projects/queries/dast-automation';

/** What the form opens on, and what it returns to once a parameter is added. */
const EMPTY_PARAMETER: AddParameterSchema = { type: '', value: '' };

interface AddParameterFormProps {
  scenarioId: number | string;
}

/**
 * Where one parameter is typed and added to a scenario.
 *
 * The server refuses a type the scenario already holds, and that refusal is put
 * back on the type field rather than toasted, because it names the field.
 *
 * @param props.scenarioId - The scenario the parameter is added to.
 */
export function AddParameterForm({ scenarioId }: Readonly<AddParameterFormProps>) {
  const queryClient = useQueryClient();

  const addParameterForm = useForm<AddParameterSchema>({
    resolver: zodResolver(buildAddParameterSchema()),
    defaultValues: EMPTY_PARAMETER,
    mode: 'onChange',
  });

  const type = useWatch({ control: addParameterForm.control, name: 'type' });
  const value = useWatch({ control: addParameterForm.control, name: 'value' });
  const typeError = addParameterForm.formState.errors.type?.message ?? '';

  const add = useMutation({
    mutationFn: (parameter: AddParameterSchema) =>
      DastAutomationService.createScanParameter(scenarioId, {
        name: parameter.type,
        value: parameter.value,
      }),

    onSuccess: () => {
      addParameterForm.reset(EMPTY_PARAMETER);
      akNotify.success(akMT('dastAutomation.parameterAdded'));

      void queryClient.invalidateQueries({
        queryKey: dastAutomationKeys.scanParameters(scenarioId),
      });
    },

    onError: (error) => {
      const nameMessage = getApiFieldErrors<'name'>(error).name?.[0];

      if (nameMessage) {
        addParameterForm.setError('type', { message: nameMessage });
      } else {
        akNotify.error(akMT('somethingWentWrong'));
      }
    },
  });

  // Empties one field, revalidating so the add control follows what is left.
  const clearField = (field: keyof AddParameterSchema) =>
    addParameterForm.setValue(field, '', { shouldValidate: true, shouldDirty: true });

  return (
    <form
      noValidate
      onSubmit={addParameterForm.handleSubmit((parameter) => add.mutate(parameter))}
      className="
        mb-5.25 grid min-w-200 grid-cols-[260px_260px_80px] content-center gap-x-7.5 border
        border-border bg-neutral-100 px-5.25 py-3.5
      "
      data-test-scenario-add-parameter
    >
      <AkInput
        id="parameter-type"
        wrapperClassName="[&_[data-slot=input-field]]:bg-background"
        placeholder={akMT('dastAutomation.enterType')}
        hasError={typeError !== ''}
        errorMessage={typeError}
        rightAdornment={
          <TypeAdornment type={type} errorMessage={typeError} onClear={() => clearField('type')} />
        }
        {...addParameterForm.register('type')}
        data-test-scenario-add-parameter-type
      />

      <AkInput
        id="parameter-value"
        wrapperClassName="[&_[data-slot=input-field]]:bg-background"
        placeholder={akMT('dastAutomation.enterType')}
        rightAdornment={
          value !== '' && (
            <ClearFieldButton
              onClear={() => clearField('value')}
              data-test-scenario-add-parameter-value-clear
            />
          )
        }
        {...addParameterForm.register('value')}
        data-test-scenario-add-parameter-value
      />

      <AkButton
        type="submit"
        loading={add.isPending}
        disabled={!addParameterForm.formState.isValid || add.isPending}
        className="h-fit"
        data-test-scenario-add-parameter-submit
      >
        {akMT('add')}
      </AkButton>
    </form>
  );
}

interface ClearFieldButtonProps extends Omit<ComponentProps<typeof AkIconButton>, 'onClick'> {
  onClear: () => void;
}

/**
 * The control that empties one field of the form.
 *
 * @param props.onClear - Called to empty the field.
 */
function ClearFieldButton({ onClear, ...props }: Readonly<ClearFieldButtonProps>) {
  return (
    <AkIconButton size="small" aria-label={akMT('clear')} onClick={onClear} {...props}>
      <AkIcon name="material-symbols:close" size="small" color="textSecondary" />
    </AkIconButton>
  );
}

interface TypeAdornmentProps {
  type: string;
  errorMessage: string;
  onClear: () => void;
}

/**
 * What sits at the right edge of the type field: why the type was refused, or
 * the control that empties it.
 *
 * @param props.type - The type typed so far.
 * @param props.errorMessage - Why the type was refused, empty when it was not.
 * @param props.onClear - Called to empty the type field.
 */
function TypeAdornment({ type, errorMessage, onClear }: Readonly<TypeAdornmentProps>) {
  if (errorMessage !== '') {
    return (
      <AkTooltip
        arrow
        side="bottom"
        align="end"
        title={
          <div className="w-66 p-1.75">
            <AkTypography
              variant="body2"
              color="inherit"
              className="min-w-55 whitespace-normal"
              data-test-scenario-add-parameter-type-error
            >
              {akMT('dastAutomation.paramTypeDupText', { type })}
            </AkTypography>
          </div>
        }
      >
        <AkIcon name="material-symbols:info" color="error" />
      </AkTooltip>
    );
  }

  if (type === '') {
    return null;
  }

  return <ClearFieldButton onClear={onClear} data-test-scenario-add-parameter-type-clear />;
}
