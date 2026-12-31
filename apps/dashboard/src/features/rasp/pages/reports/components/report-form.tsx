import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent, type ReactNode } from 'react';

import {
  RaspService,
  type ApiRaspReportRequest,
  type ApiRaspReportRow,
} from '@irene/api/services/rasp';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerFooter,
  AkDrawerHeader,
} from '@irene/ui/ak-drawer';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppsOptions } from '@/features/rasp/queries/common';
import { raspReportsKey } from '@/features/rasp/queries/reports';
import { raspRefusalText, readRaspRefusal } from '@/features/rasp/utils/refusal';

import { addRecipients, isFullAddress, LONGEST_NAME, MOST_RECIPIENTS } from '../utils';
import { Choice } from './choice';
import { RecipientsInput } from './recipients-input';
import { ScheduleFields } from './schedule-fields';

/** What the Apps field reads for every app, and for a choice of several it cannot make itself. */
const ALL_APPS = 'all';
const CURRENT_APPS = 'current';

/** A new report: every app, each Monday at eight where the member is. */
const newReport = (): ApiRaspReportRequest => ({
  name: '',
  appIds: [],
  cadence: 'weekly',
  weekday: 0,
  monthDay: '1',
  hour: 8,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  recipients: [],
});

/** What is wrong with the name or the recipients, undefined when nothing is. */
interface FormErrors {
  name?: string;
  recipients?: string;
}

/** Checks what the member filled in, before rasp-api checks it again. */
function checkReport({ name, recipients }: ApiRaspReportRequest): FormErrors {
  const wrong = recipients.find((address) => !isFullAddress(address));
  const errors: FormErrors = {};

  if (!name.trim()) {
    errors.name = akMT('rasp.reports.form.errors.nameRequired');
  }

  if (recipients.length === 0) {
    errors.recipients = akMT('rasp.reports.form.errors.recipientsRequired');
  } else if (wrong) {
    errors.recipients = akMT('rasp.reports.form.errors.notAnAddress', { text: wrong });
  } else if (recipients.length > MOST_RECIPIENTS) {
    errors.recipients = akMT('rasp.reports.form.errors.tooManyRecipients', {
      count: MOST_RECIPIENTS,
    });
  }

  return errors;
}

/** The Apps field: every app, or one. */
function AppsChoice({
  appIds,
  initial,
  onChange,
}: Readonly<{ appIds: string[]; initial: string[]; onChange: (appIds: string[]) => void }>) {
  const apps = useQuery(raspAppsOptions(useRaspOrganizationId()));

  const listed =
    apps.data?.map(({ appId, name }) => ({ value: appId, label: name ?? appId })) ?? [];

  const [chosen] = appIds;

  /* An app the list does not hold, or not yet, is still the one the report covers. */
  const isUnlisted = appIds.length === 1 && !listed.some(({ value }) => value === chosen);

  return (
    <Choice
      label={akMT('rasp.reports.form.apps')}
      value={appIds.length > 1 ? CURRENT_APPS : (chosen ?? ALL_APPS)}
      options={[
        { value: ALL_APPS, label: akMT('rasp.reports.allApps') },
        ...(initial.length > 1
          ? [
              {
                value: CURRENT_APPS,
                label: akMT('rasp.reports.form.currentApps', { count: initial.length }),
              },
            ]
          : []),
        ...(isUnlisted ? [{ value: chosen, label: chosen }] : []),
        ...listed,
      ]}
      onChange={(value) => {
        if (value === CURRENT_APPS) {
          onChange(initial);
        } else {
          onChange(value === ALL_APPS ? [] : [value]);
        }
      }}
    />
  );
}

/** A line under a field: what is wrong with it, or how to fill it in. */
const FieldLine = ({
  id,
  error,
  hint,
}: Readonly<{ id: string; error?: ReactNode; hint?: ReactNode }>) => (
  <AkTypography id={id} variant="body2" color={error ? 'error' : 'textSecondary'} breakWord>
    {error ?? hint}
  </AkTypography>
);

/** Props for `ReportForm`. */
interface ReportFormProps {
  report?: ApiRaspReportRow;
  onClose: () => void;
  onSaved: (report: ApiRaspReportRow) => void;
}

/** The fields. They are filled once, from the report being edited or a new one. */
function ReportForm({ report: saved, onClose, onSaved }: Readonly<ReportFormProps>) {
  const id = useId();
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [report, setReport] = useState<ApiRaspReportRequest>(() => saved ?? newReport());
  const [draft, setDraft] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  const save = useMutation({
    mutationFn: async (next: ApiRaspReportRequest) => {
      const body = {
        name: next.name.trim(),
        appIds: next.appIds,
        cadence: next.cadence,
        weekday: next.weekday,
        monthDay: next.monthDay,
        hour: next.hour,
        timezone: next.timezone,
        recipients: next.recipients,
      };

      const answer = await (saved
        ? RaspService.updateReport(organizationId, saved.id, { ...body, revision: saved.revision })
        : RaspService.createReport(organizationId, body));

      return answer.report;
    },
    onSuccess: (next) => {
      void queryClient.invalidateQueries({ queryKey: raspReportsKey(organizationId) });

      akNotify.success(
        saved ? akMT('rasp.reports.done.updated') : akMT('rasp.reports.done.scheduled')
      );

      onSaved(next);
    },
    onError: (error) => {
      if (readRaspRefusal(error).reason === 'report_name_taken') {
        setErrors({ name: akMT('rasp.reports.form.errors.nameTaken') });
      }
    },
  });

  const change = (next: Partial<ApiRaspReportRequest>) =>
    setReport((current) => ({ ...current, ...next }));

  const submit = (event: FormEvent) => {
    event.preventDefault();

    /* Enter in the name field submits before the recipients field is left. */
    const next = { ...report, recipients: addRecipients(report.recipients, draft) };
    const found = checkReport(next);

    setErrors(found);

    if (!found.name && !found.recipients) {
      save.mutate(next);
    }
  };

  const refusal = save.isError ? readRaspRefusal(save.error).reason : '';

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={submit}>
      <AkDrawerBody className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <AkLabel htmlFor={`${id}-name`} size="small">
            {akMT('rasp.reports.form.name')}
          </AkLabel>

          <AkInput
            id={`${id}-name`}
            value={report.name}
            maxLength={LONGEST_NAME}
            placeholder={akMT('rasp.reports.form.namePlaceholder')}
            hasError={Boolean(errors.name)}
            aria-describedby={`${id}-name-line`}
            onChange={(event) => change({ name: event.target.value })}
          />

          <FieldLine id={`${id}-name-line`} error={errors.name} />
        </div>

        <AppsChoice
          appIds={report.appIds}
          initial={saved?.appIds ?? []}
          onChange={(appIds) => change({ appIds })}
        />

        <ScheduleFields report={report} onChange={change} />

        <div className="flex flex-col gap-1">
          <AkLabel htmlFor={`${id}-recipients`} size="small">
            {akMT('rasp.reports.form.recipients')}
          </AkLabel>

          <RecipientsInput
            id={`${id}-recipients`}
            describedBy={`${id}-recipients-line`}
            recipients={report.recipients}
            draft={draft}
            isInvalid={Boolean(errors.recipients)}
            onChange={(next) => {
              change({ recipients: next.recipients });
              setDraft(next.draft);
            }}
          />

          <FieldLine
            id={`${id}-recipients-line`}
            error={errors.recipients}
            hint={akMT('rasp.reports.form.recipientsHint')}
          />
        </div>

        {save.isError && refusal !== 'report_name_taken' && (
          <AkAlert variant="error" data-test-rasp-report-form-error>
            <AkAlertDescription>
              {refusal === 'changed_meanwhile'
                ? akMT('rasp.reports.form.errors.changedMeanwhile')
                : raspRefusalText(save.error)}
            </AkAlertDescription>
          </AkAlert>
        )}
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton type="submit" loading={save.isPending}>
          {saved ? akMT('rasp.reports.form.save') : akMT('rasp.reports.schedule')}
        </AkButton>

        <AkButton type="button" variant="outlined" color="neutral" onClick={onClose}>
          {akMT('cancel')}
        </AkButton>
      </AkDrawerFooter>
    </form>
  );
}

/**
 * The panel that schedules a report, or edits one. A refused save keeps what
 * was filled in.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.report - The report to edit; a new one without it.
 * @param props.onClose - Called when it is closed without saving.
 * @param props.onSaved - Called with the report rasp-api saved.
 */
export function ReportFormDrawer({
  isOpen,
  report,
  onClose,
  onSaved,
}: Readonly<ReportFormProps & { isOpen: boolean }>) {
  return (
    <AkDrawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent
        className="w-130 max-w-full"
        aria-describedby={undefined}
        data-test-rasp-report-form
      >
        <AkDrawerHeader
          title={
            report ? akMT('rasp.reports.form.editTitle') : akMT('rasp.reports.form.scheduleTitle')
          }
          closeLabel={akMT('close')}
        />

        <ReportForm report={report} onClose={onClose} onSaved={onSaved} />
      </AkDrawerContent>
    </AkDrawer>
  );
}
