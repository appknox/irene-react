import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type KeyboardEvent } from 'react';

import { SavedReportService, type ApiSavedReportSummary } from '@irene/api/services/saved-report';
import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { cn } from '@irene/ui/cn';

import {
  buildReportNameSchema,
  REPORT_NAME_MAX_LENGTH,
} from '@/features/reports/schemas/report-name';

import { savedReportKeys } from '@/features/reports/queries/saved-reports';
import { getLunaErrorMessage } from '@/features/reports/utils';

interface RenameInPlaceProps {
  report: Pick<ApiSavedReportSummary, 'id' | 'name'>;
  /** Closes the field: the name was kept, left as it was, or the rename was cancelled. */
  onDone: () => void;
  /** A row of the saved reports list, or the report's title at the top of its page. */
  size?: 'row' | 'title';
}

const SIZE_CLASS = {
  row: 'h-8.5 px-2 text-base',
  title: '-mx-1.5 h-9 px-1.5 text-3xl leading-8 font-bold',
};

/**
 * A report's name as a field in place, opened from Rename: in its row of the
 * list, or over the title on the report's own page.
 *
 * Enter or leaving the field keeps the new name, Escape leaves the name as it
 * was, and the same name closes it without a round trip. A name the schema or
 * Luna refuses (empty, too long, already taken) keeps the field open with the
 * reason under it.
 *
 * @param props.report - The report being renamed.
 * @param props.onDone - Closes the field.
 * @param props.size - Where the field sits, which sets its size.
 */
export function RenameInPlace({ report, onDone, size = 'row' }: Readonly<RenameInPlaceProps>) {
  const queryClient = useQueryClient();
  const errorId = useId();
  const [value, setValue] = useState(report.name);
  const [error, setError] = useState<string | null>(null);
  /* Escape closes the field; the blur that follows must not keep what was typed. */
  const isClosed = useRef(false);

  const rename = useMutation({
    mutationFn: (name: string) => SavedReportService.updateSavedReport(report.id, { name }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(savedReportKeys.detail(report.id), updated);
      await queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });
      onDone();
    },
    onError: unlessRateLimited((refusal) => {
      setError(getLunaErrorMessage(refusal));
    }),
  });

  const close = () => {
    isClosed.current = true;
    onDone();
  };

  const submit = () => {
    /* A refusal stands until the name changes, so leaving the field does not send the same name again. */
    if (isClosed.current || rename.isPending || error) {
      return;
    }

    const parsed = buildReportNameSchema().safeParse({ name: value });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null);
    } else if (parsed.data.name === report.name) {
      close();
    } else {
      rename.mutate(parsed.data.name);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      submit();
    } else if (event.key === 'Escape') {
      close();
    }
  };

  return (
    <div
      className={cn('min-w-0 flex-1', size === 'title' && 'max-w-160')}
      data-test-saved-reports-rename
    >
      <input
        autoFocus
        value={value}
        maxLength={REPORT_NAME_MAX_LENGTH}
        readOnly={rename.isPending}
        aria-label={akMT('reportModule.savedReports.reportName')}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          `
            w-full rounded-sm border bg-background text-foreground outline-none
            focus:ring-2 focus:ring-primary/40
          `,
          SIZE_CLASS[size],
          error ? 'border-danger' : 'border-primary'
        )}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
        }}
        onKeyDown={onKeyDown}
        onBlur={submit}
        data-test-saved-reports-rename-input
      />

      {error && (
        <p id={errorId} role="alert" className="m-0 mt-1 text-md leading-4.5 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
