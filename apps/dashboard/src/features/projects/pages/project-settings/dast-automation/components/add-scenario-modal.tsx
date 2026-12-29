import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';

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
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkInput } from '@irene/ui/ak-input';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  AddScenarioFormField,
  buildAddScenarioSchema,
  type AddScenarioSchema,
} from '@/features/projects/pages/project-settings/dast-automation/schemas/scenario';

interface AddScenarioModalProps {
  open: boolean;
  saving?: boolean;
  onClose: () => void;
  onAdd: (name: string, isActive: boolean) => void;
}

/** What the dialog opens on, and what closing it returns the fields to. */
const EMPTY_SCENARIO: AddScenarioSchema = { name: '', isActive: false };

/**
 * Where a scenario is named and switched on before it is added.
 *
 * @param props.open - Whether the dialog is open.
 * @param props.saving - Whether the add is in flight.
 * @param props.onClose - Closes the dialog.
 * @param props.onAdd - Called with the name and whether the scenario starts active.
 */
export function AddScenarioModal({
  open,
  saving,
  onClose,
  onAdd,
}: Readonly<AddScenarioModalProps>) {
  const addScenarioForm = useForm<AddScenarioSchema>({
    resolver: zodResolver(buildAddScenarioSchema()),
    defaultValues: EMPTY_SCENARIO,
    mode: 'onChange',
  });

  // Empties the fields as well as closing, so the next opening starts clean.
  const close = () => {
    addScenarioForm.reset(EMPTY_SCENARIO);
    onClose();
  };

  return (
    <AkModal open={open} onOpenChange={(next) => !next && close()}>
      <AkModalContent aria-describedby={undefined} data-test-dast-automation-add-scenario>
        <AkModalHeader title={akMT('dastAutomation.addScenario')} closeLabel={akMT('close')} />

        <AkFormProvider {...addScenarioForm}>
          <form
            noValidate
            onSubmit={addScenarioForm.handleSubmit(({ name, isActive }) =>
              onAdd(name.trim(), isActive)
            )}
          >
            <AkModalBody noGutter className="flex min-w-105 flex-col gap-3.5 p-5.25">
              <AddScenarioFormField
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
                  data-test-dast-automation-add-scenario-name
                />
              </AddScenarioFormField>

              <div className="flex items-center gap-7">
                <AkTypography color="neutral" className="min-w-18.75">
                  {akMT('status')}
                </AkTypography>

                <Controller
                  control={addScenarioForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <AkToggle
                      size="small"
                      checked={field.value}
                      aria-label={akMT('status')}
                      onCheckedChange={field.onChange}
                      data-test-dast-automation-add-scenario-status
                    />
                  )}
                />
              </div>
            </AkModalBody>

            <AkModalFooter className="flex-col p-0">
              <AkDivider />

              <div className="flex w-full items-center gap-2.5 px-5.25 py-3.5">
                <AkButton
                  type="button"
                  variant="outlined"
                  color="neutral"
                  disabled={saving}
                  onClick={close}
                  data-test-dast-automation-add-scenario-cancel
                >
                  {akMT('cancel')}
                </AkButton>

                <AkButton
                  type="submit"
                  loading={saving}
                  disabled={!addScenarioForm.formState.isValid || saving}
                  data-test-dast-automation-add-scenario-confirm
                >
                  {akMT('add')}
                </AkButton>
              </div>
            </AkModalFooter>
          </form>
        </AkFormProvider>
      </AkModalContent>
    </AkModal>
  );
}
