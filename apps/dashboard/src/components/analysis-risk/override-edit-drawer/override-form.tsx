import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTextarea } from '@irene/ui/ak-textarea';
import { AkTypography } from '@irene/ui/ak-typography';

import { getRiskLabel, OVERRIDABLE_RISKS } from '@/components/analysis-risk/risk';

import {
  buildOverrideFormSchema,
  OverrideFormField,
  type OverrideFormSchema,
} from './override-form-schema';

import { LabelDivider } from './label-divider';
import { VulnerabilityName } from './vulnerability-name';
import type { RiskOverrideModel } from './types';

interface OverrideFormProps {
  model: RiskOverrideModel;
  onCancel: () => void;
  onSaved: () => void;
}

/**
 * Where a severity is chosen, explained, and saved.
 *
 * The severity the scan itself reported is left out of the list, because
 * overriding a finding to what it already is says nothing. The reason is
 * required: the server refuses an override without one.
 *
 * @param props.model - What the drawer draws and calls.
 * @param props.onCancel - Leaves the form, back to the details or out of the drawer.
 * @param props.onSaved - Called once the severity is saved.
 */
export function OverrideForm({ model, onCancel, onSaved }: Readonly<OverrideFormProps>) {
  const selectableRisks = OVERRIDABLE_RISKS.filter((risk) => risk !== model.risk);
  const criteriaOptions = model.overrideCriteriaOptions;
  const onlyCriterion = criteriaOptions.length === 1 ? criteriaOptions[0] : undefined;

  // No severity is offered until one is picked, so a finding with no override opens empty.
  const openingRisk =
    model.overriddenRisk !== null && selectableRisks.includes(model.overriddenRisk)
      ? String(model.overriddenRisk)
      : '';

  const openingCriteria =
    onlyCriterion?.value ??
    criteriaOptions.find((option) => option.value === model.overrideCriteria)?.value ??
    '';

  const overrideForm = useForm<OverrideFormSchema>({
    resolver: zodResolver(buildOverrideFormSchema()),
    mode: 'onChange',

    defaultValues: {
      risk: openingRisk,
      criteria: openingCriteria,
      comment: model.overriddenRiskComment ?? '',
    },
  });

  const selectedRisk = useWatch({ control: overrideForm.control, name: 'risk' });
  const { isDirty, isValid, isSubmitting } = overrideForm.formState;

  // Saves the chosen severity, then hands back to the drawer.
  const saveOverride = async ({ risk, criteria, comment }: OverrideFormSchema) => {
    await model.saveOverride(Number(risk), comment, criteria);
    onSaved();
  };

  return (
    <AkFormProvider {...overrideForm}>
      <form
        noValidate
        onSubmit={overrideForm.handleSubmit(saveOverride)}
        data-test-override-drawer-form
      >
        <VulnerabilityName model={model} />

        <AkDivider color="dark" />

        <div className="p-5.25">
          <div className="flex flex-col gap-1.75">
            <AkTypography tag="h6" color="textSecondary" fontWeight="medium" className="text-sm">
              {akMT('editOverrideVulnerability.overrideTo')}
            </AkTypography>

            <div className="flex items-center">
              <Controller
                control={overrideForm.control}
                name="risk"
                render={({ field }) => (
                  <AkSelect value={field.value} onValueChange={field.onChange}>
                    <AkSelectTrigger className="w-45" data-test-override-drawer-risk-select>
                      <AkSelectValue
                        placeholder={akMT('editOverrideVulnerability.selectTheSeverity')}
                      />
                    </AkSelectTrigger>

                    <AkSelectContent>
                      {selectableRisks.map((value) => (
                        <AkSelectItem key={value} value={String(value)}>
                          {value === ENUMS.RISK.NONE
                            ? akMT('ignoreVulnerability')
                            : getRiskLabel(value)}
                        </AkSelectItem>
                      ))}
                    </AkSelectContent>
                  </AkSelect>
                )}
              />

              <LabelDivider label={akMT('for')} />

              {onlyCriterion === undefined ? (
                <Controller
                  control={overrideForm.control}
                  name="criteria"
                  render={({ field }) => (
                    <AkSelect value={field.value} onValueChange={field.onChange}>
                      <AkSelectTrigger className="w-80" data-test-override-drawer-criteria-select>
                        <AkSelectValue
                          placeholder={akMT('editOverrideVulnerability.selectACriteria')}
                        />
                      </AkSelectTrigger>

                      <AkSelectContent>
                        {criteriaOptions.map((option) => (
                          <AkSelectItem key={option.value} value={option.value}>
                            {option.label}
                          </AkSelectItem>
                        ))}
                      </AkSelectContent>
                    </AkSelect>
                  )}
                />
              ) : (
                <AkTypography className="px-1.75" data-test-override-drawer-criteria-text>
                  {onlyCriterion.label}
                </AkTypography>
              )}
            </div>

            {selectedRisk === String(ENUMS.RISK.NONE) && (
              <div
                className="mt-1.75 flex items-center gap-1.75"
                data-test-override-drawer-ignore-helper
              >
                <AkIcon name="material-symbols:info" size="small" className="shrink-0" />

                <AkTypography color="textSecondary" className="text-sm">
                  {model.ignoreVulnerabilityHelperText}
                </AkTypography>
              </div>
            )}
          </div>

          <OverrideFormField
            name="comment"
            className="mt-5.25 gap-1.75"
            label={
              <AkTypography
                tag="span"
                color="textSecondary"
                fontWeight="medium"
                className="text-sm"
              >
                {akMT('reason')}
              </AkTypography>
            }
          >
            <AkTextarea
              rows={6}
              placeholder={akMT('editOverrideVulnerability.reasonForOverridePlaceholder')}
              data-test-override-drawer-comment
            />
          </OverrideFormField>
        </div>

        <AkDivider color="dark" />

        <div className="flex items-center gap-3.5 px-5.25 py-3.5">
          <AkButton
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty || !isValid || isSubmitting}
            data-test-override-drawer-save-button
          >
            {akMT('save')}
          </AkButton>

          <AkButton
            type="button"
            variant="outlined"
            color="neutral"
            disabled={isSubmitting}
            onClick={onCancel}
            data-test-override-drawer-cancel-button
          >
            {akMT('cancel')}
          </AkButton>
        </div>
      </form>
    </AkFormProvider>
  );
}
