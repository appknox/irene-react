import { zodResolver } from '@hookform/resolvers/zod';
import { useRef } from 'react';
import { useForm } from 'react-hook-form';

import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkInput } from '@irene/ui/ak-input';
import { cn } from '@irene/ui/cn';

import {
  buildReportNameSchema,
  REPORT_NAME_MAX_LENGTH,
  ReportNameFormField,
  type ReportNameFormSchema,
} from '@/features/reports/schemas/report-name';

import { getLunaErrorMessage } from '@/features/reports/utils/report-data';

interface RenameFieldProps {
  currentName: string;
  size?: 'row' | 'title';
  onRename: (name: string) => Promise<unknown>;
  onClose: () => void;
}

/**
 * A report's name as a field in place, shared by every rename: a row of the
 * saved reports list, a saved report's title and a generated report's title.
 *
 * The name is checked against the report-name schema. Enter or leaving the
 * field submits it; Escape, or the same name, closes the field without a round
 * trip. A name the schema refuses (empty, too long), or one `onRename` rejects
 * for with Luna's reason (already taken), keeps the field open with the reason
 * under it until the name changes.
 *
 * @param props.currentName - The name the report has now, which the field starts from.
 * @param props.size - A row of the list, or the title at the top of a report.
 * @param props.onRename - Saves a new, valid name; the field stays read-only until it settles.
 * @param props.onClose - Closes the field without renaming.
 */
export function RenameField({
  currentName,
  size = 'row',
  onRename,
  onClose,
}: Readonly<RenameFieldProps>) {
  const form = useForm<ReportNameFormSchema>({
    resolver: zodResolver(buildReportNameSchema()),
    defaultValues: { name: currentName },
  });

  const { isSubmitting } = form.formState;
  /* Escape closes the field; the blur that follows must not keep what was typed. */
  const isClosed = useRef(false);

  const close = () => {
    isClosed.current = true;
    onClose();
  };

  const rename = async ({ name }: ReportNameFormSchema) => {
    if (name === currentName) {
      close();

      return;
    }

    await onRename(name).catch(
      unlessRateLimited((refusal) => {
        form.setError('name', { message: getLunaErrorMessage(refusal) });
      })
    );
  };

  /* A refusal stands until the name changes, so leaving the field does not send the same name again. */
  const trySubmit = () => {
    if (isClosed.current || form.formState.isSubmitting || form.getFieldState('name').error) {
      return;
    }

    void form.handleSubmit(rename)();
  };

  return (
    <AkFormProvider {...form}>
      <form
        noValidate
        className={cn('min-w-0 flex-1', size === 'title' && 'max-w-160')}
        onSubmit={(event) => {
          event.preventDefault();
          trySubmit();
        }}
        data-test-rename-field
      >
        <ReportNameFormField name="name" className="gap-1">
          <AkInput
            autoFocus
            maxLength={REPORT_NAME_MAX_LENGTH}
            readOnly={isSubmitting}
            aria-label={akMT('reportModule.savedReports.reportName')}
            fieldClassName={cn(
              'border-primary bg-background',
              size === 'title' ? '-mx-1.5 h-9' : 'h-8.5'
            )}
            className={cn(
              'text-foreground',
              size === 'title' ? 'px-1.5 text-3xl leading-8 font-bold' : 'px-2 text-base'
            )}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                close();
              }
            }}
            onBlur={trySubmit}
            data-test-rename-input
          />
        </ReportNameFormField>
      </form>
    </AkFormProvider>
  );
}
