import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

import { readRaspRefusal } from '@/features/rasp/utils/refusal';

/**
 * What stands in for a panel's content while it is read: a few placeholder
 * lines, and a label a screen reader announces.
 *
 * @param props.label - What is being read; "Loading" unless given.
 * @param props.rows - How many placeholder lines to draw.
 */
export function RaspLoadingState({ label, rows = 3 }: Readonly<{ label?: string; rows?: number }>) {
  return (
    <div role="status" className="flex flex-col gap-3 p-4" data-test-rasp-loading-state>
      <span className="sr-only">{label ?? akMT('rasp.common.loading')}</span>

      {Array.from({ length: rows }, (_, row) => (
        <AkSkeleton key={row} className="h-5 w-full" />
      ))}
    </div>
  );
}

/**
 * What a panel says when it has nothing to show, and why it may be empty.
 *
 * @param props.title - That it is empty, e.g. "No apps yet".
 * @param props.hint - What fills it, or why nothing does.
 * @param props.picture - An illustration above the title.
 * @param props.action - A control that fills it, when the member may.
 */
export function RaspEmptyState({
  title,
  hint,
  picture,
  action,
}: Readonly<{ title: ReactNode; hint?: ReactNode; picture?: ReactNode; action?: ReactNode }>) {
  return (
    <div
      className="flex flex-col items-center gap-2 px-4 py-10 text-center"
      data-test-rasp-empty-state
    >
      {picture}

      <AkTypography tag="h3" variant="subtitle2">
        {title}
      </AkTypography>

      {hint && (
        <AkTypography variant="body2" color="textSecondary" className="max-w-120">
          {hint}
        </AkTypography>
      )}

      {action}
    </div>
  );
}

/**
 * What a panel says when its read was refused: that it was, and rasp-api's own
 * status, reason and sentence, verbatim, so the member can quote it.
 *
 * @param props.error - Whatever the query rejected with.
 * @param props.onRetry - Reads it again. Without it, no control is shown.
 */
export function RaspErrorState({
  error,
  onRetry,
}: Readonly<{ error: unknown; onRetry?: () => void }>) {
  const { status, reason, detail } = readRaspRefusal(error);
  const refusal = [status, reason, detail].filter(Boolean).join(' ');

  return (
    <div className="p-4" data-test-rasp-error-state>
      <AkAlert variant="error">
        <AkAlertTitle>{akMT('rasp.common.refused')}</AkAlertTitle>

        <AkAlertDescription>
          {refusal && <span data-test-rasp-error-state-refusal>{refusal}</span>}

          {onRetry && (
            <AkButton variant="outlined" color="neutral" size="sm" onClick={onRetry}>
              {akMT('retry')}
            </AkButton>
          )}
        </AkAlertDescription>
      </AkAlert>
    </div>
  );
}
