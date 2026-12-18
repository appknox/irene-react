import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RASP_SCHEDULE_REPORT_ID } from '@/features/rasp/pages/integrations/anchors';
import { raspIntegrationsKeys } from '@/features/rasp/queries/integrations';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/** The cadences rasp-api schedules a report on. */
const CADENCES = ['daily', 'weekly', 'monthly'] as const;

/** The formats a report renders in; rasp-api renders CSV only for now. */
const FORMATS = ['csv'] as const;

/** The longest report name rasp-api accepts. */
const MAX_NAME = 128;

/**
 * Splits the recipients field into addresses, dropping empty entries.
 *
 * @param recipients - The field, comma separated.
 * @returns The addresses, trimmed.
 */
const parseRecipients = (recipients: string) =>
  recipients
    .split(',')
    .map((recipient) => recipient.trim())
    .filter(Boolean);

/**
 * The form that schedules a report: its name, cadence, recipients and format.
 * On success the name clears and the reports are read again.
 */
export function RaspScheduleReportForm() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [cadence, setCadence] = useState<string>('weekly');
  const [recipients, setRecipients] = useState('');
  const [format, setFormat] = useState<string>(FORMATS[0]);

  const create = useMutation({
    mutationFn: () =>
      RaspService.createReport(organizationId, {
        name: name.trim(),
        cadence,
        recipients: parseRecipients(recipients),
        format,
      }),
    onSuccess: () => {
      setName('');

      void queryClient.invalidateQueries({
        queryKey: raspIntegrationsKeys.reports(organizationId),
      });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <RaspPanel
      title={akMT('rasp.integrations.reports.form.title')}
      note={akMT('rasp.integrations.reports.form.note')}
    >
      <form
        id={RASP_SCHEDULE_REPORT_ID}
        onSubmit={submit}
        className="flex scroll-mt-4 flex-wrap items-end gap-4 px-4 py-3"
        data-test-rasp-schedule-report-form
      >
        <div className="flex w-60 flex-col gap-1">
          <AkLabel htmlFor="rasp-report-name" size="small">
            {akMT('rasp.integrations.reports.form.name')}
          </AkLabel>

          <AkInput
            id="rasp-report-name"
            required
            value={name}
            maxLength={MAX_NAME}
            placeholder={akMT('rasp.integrations.reports.form.namePlaceholder')}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="flex w-40 flex-col gap-1">
          <AkLabel id="rasp-report-cadence-label" size="small">
            {akMT('rasp.integrations.reports.form.cadence')}
          </AkLabel>

          <AkSelect value={cadence} onValueChange={setCadence}>
            <AkSelectTrigger aria-labelledby="rasp-report-cadence-label" className="h-9 w-full">
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              {CADENCES.map((option) => (
                <AkSelectItem key={option} value={option}>
                  {akMT(`rasp.integrations.reports.form.cadences.${option}`)}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        </div>

        <div className="flex w-80 flex-col gap-1">
          <AkLabel htmlFor="rasp-report-recipients" size="small">
            {akMT('rasp.integrations.reports.form.recipients')}
          </AkLabel>

          <AkInput
            id="rasp-report-recipients"
            value={recipients}
            placeholder={akMT('rasp.integrations.reports.form.recipientsPlaceholder')}
            onChange={(event) => setRecipients(event.target.value)}
          />
        </div>

        <div className="flex w-40 flex-col gap-1">
          <AkLabel id="rasp-report-format-label" size="small">
            {akMT('rasp.integrations.reports.form.format')}
          </AkLabel>

          <AkSelect value={format} onValueChange={setFormat}>
            <AkSelectTrigger aria-labelledby="rasp-report-format-label" className="h-9 w-full">
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              {FORMATS.map((option) => (
                <AkSelectItem key={option} value={option}>
                  {option}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        </div>

        <AkButton type="submit" disabled={!name.trim()} loading={create.isPending}>
          {akMT('rasp.integrations.reports.form.submit')}
        </AkButton>
      </form>

      <RaspPanelBody>
        {create.isError && (
          <AkAlert variant="error" data-test-rasp-schedule-report-error>
            <AkAlertDescription>{raspRefusalText(create.error)}</AkAlertDescription>
          </AkAlert>
        )}

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.integrations.reports.form.footnote')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
