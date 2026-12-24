import { useMutation } from '@tanstack/react-query';
import { useId, useState } from 'react';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerFooter,
  AkDrawerHeader,
} from '@irene/ui/ak-drawer';

import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiSavedReport } from '@irene/api/services/saved-report';

import { REPORT_NAME_MAX_LENGTH } from '@/features/reports/schemas/report-name';
import { getLunaErrorMessage } from '@/features/reports/utils/report-data';

interface SaveChangesDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportName: string;
  whatChanged: string;
  copyName: string;
  update: () => Promise<ApiSavedReport>;
  saveAsNew: (name: string) => Promise<ApiSavedReport>;
  onSaved: (report: ApiSavedReport, asNew: boolean) => void;
}

/**
 * Saves the changes made to a saved report: over it, or as a new report that
 * leaves it exactly as it was.
 *
 * @param props.open - Whether the drawer is open.
 * @param props.onOpenChange - Opens or closes it.
 * @param props.reportName - The saved report's name.
 * @param props.whatChanged - The changes, in words.
 * @param props.copyName - The name a new report starts from.
 * @param props.update - Saves over the report.
 * @param props.saveAsNew - Saves a new report under a name.
 * @param props.onSaved - Runs with the report saved, and whether it is new.
 */
export function SaveChangesDrawer(props: Readonly<SaveChangesDrawerProps>) {
  const { open, onOpenChange, reportName, whatChanged, copyName, update, saveAsNew, onSaved } =
    props;

  const [asNew, setAsNew] = useState(false);
  const radioId = useId();
  const [name, setName] = useState(copyName);
  const [error, setError] = useState('');

  const openChange = (isOpen: boolean) => {
    setAsNew(false);
    setName(copyName);
    setError('');
    onOpenChange(isOpen);
  };

  const saving = useMutation({
    mutationFn: () => (asNew ? saveAsNew(name.trim()) : update()),
    onSuccess: (report) => {
      openChange(false);
      onSaved(report, asNew);
    },
    onError: unlessRateLimited((failure) => setError(getLunaErrorMessage(failure))),
  });

  const option = (value: 'update' | 'new', label: string, description: string) => (
    <label
      htmlFor={`${radioId}-${value}`}
      className="
        flex cursor-pointer items-start gap-3 rounded-sm border border-border px-3.5 py-3
        hover:bg-hover-light
        has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5
      "
    >
      <AkRadio id={`${radioId}-${value}`} value={value} color="primary" className="mt-0.5" />

      <span className="flex flex-col gap-1">
        <AkTypography tag="span" fontWeight="medium">
          {label}
        </AkTypography>

        <AkTypography tag="span" variant="body2" color="textSecondary">
          {description}
        </AkTypography>
      </span>
    </label>
  );

  return (
    <AkDrawer open={open} onOpenChange={openChange}>
      <AkDrawerContent className="w-110 max-w-full" aria-describedby={undefined}>
        <AkDrawerHeader title={akMT('reportModule.view.saveChanges')} closeLabel={akMT('close')} />

        <AkDrawerBody className="flex flex-1 flex-col gap-4">
          <AkTypography>{akMT('reportModule.view.youChanged', { name: reportName })}</AkTypography>

          <div className="rounded-sm bg-background-subtle px-3.5 py-2.5">
            <AkTypography variant="body2" color="textSecondary">
              {akMT('reportModule.view.whatChanged')}
            </AkTypography>

            <AkTypography data-test-save-changes-summary>{whatChanged}</AkTypography>
          </div>

          <AkRadioGroup
            value={asNew ? 'new' : 'update'}
            onValueChange={(value) => setAsNew(value === 'new')}
            aria-label={akMT('reportModule.view.howToSave')}
            className="flex-col flex-nowrap items-stretch gap-2"
          >
            {option(
              'update',
              akMT('reportModule.view.updateThisReport'),
              akMT('reportModule.view.updateDescription')
            )}

            {option(
              'new',
              akMT('reportModule.view.saveAsNew'),
              akMT('reportModule.view.saveAsNewDescription', { name: reportName })
            )}
          </AkRadioGroup>

          {asNew && (
            <AkInput
              autoFocus
              value={name}
              maxLength={REPORT_NAME_MAX_LENGTH}
              aria-label={akMT('reportModule.view.newReportName')}
              onChange={(event) => setName(event.target.value)}
            />
          )}

          {error && (
            <AkTypography color="error" role="alert">
              {error}
            </AkTypography>
          )}
        </AkDrawerBody>

        <AkDrawerFooter className="flex justify-end gap-2">
          <AkButton variant="outlined" color="neutral" onClick={() => openChange(false)}>
            {akMT('cancel')}
          </AkButton>

          <AkButton
            loading={saving.isPending}
            disabled={asNew && !name.trim()}
            onClick={() => saving.mutate()}
            data-test-save-changes-confirm
          >
            {asNew ? akMT('reportModule.view.saveAsNew') : akMT('reportModule.view.updateReport')}
          </AkButton>
        </AkDrawerFooter>
      </AkDrawerContent>
    </AkDrawer>
  );
}
