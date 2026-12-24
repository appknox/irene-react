import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

/** Widths of the five table rows' cells, varied so it reads as rows of data. */
const ROW_WIDTHS = [
  ['62%', '30%', '24%', '36%'],
  ['54%', '26%', '28%', '30%'],
  ['68%', '34%', '22%', '40%'],
  ['58%', '28%', '30%', '34%'],
  ['64%', '32%', '26%', '38%'],
];

/** Two lines of reply text, at the real reply's size. */
function ReplySkeleton() {
  return (
    <div className="flex flex-col gap-1.5 py-0.5">
      <AkSkeleton className="h-3.5 w-full" />

      <AkSkeleton className="h-3.5 w-3/5" />
    </div>
  );
}

/** The report card: header with its toggle pill, a header row and five rows, and the footer with its three icon buttons. */
export function ReportCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-background"
      data-test-report-card-skeleton
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <AkSkeleton className="size-7.5 shrink-0 rounded-md" />

        <AkSkeleton className="h-4 flex-1" />

        <AkSkeleton className="h-9 w-31 shrink-0 rounded-md" />
      </div>

      <div className="flex h-8 items-center gap-3 bg-background-subtle px-3">
        {ROW_WIDTHS[0].map((width, index) => (
          <AkSkeleton key={index} className="h-2.5" width={`${Number.parseInt(width, 10) / 2}%`} />
        ))}
      </div>

      {ROW_WIDTHS.map((widths, row) => (
        <div
          key={row}
          className="flex h-8.5 items-center gap-3 border-t border-divider-subtle px-3"
        >
          {widths.map((width, index) => (
            <AkSkeleton key={index} className="h-3" width={`${Number.parseInt(width, 10) / 2}%`} />
          ))}
        </div>
      ))}

      <div className="flex items-center gap-2 border-t border-border bg-background-subtle px-4 py-2.5">
        <AkSkeleton className="h-3 w-40" />

        <span className="flex-1" />

        <AkSkeleton className="size-8 rounded-sm" />

        <AkSkeleton className="size-8 rounded-sm" />

        <AkSkeleton className="size-8 rounded-sm" />
      </div>
    </div>
  );
}

/**
 * What stands in for a report while it is on its way: two lines of reply and the
 * card, in the real sizes, so that nothing moves when they arrive. It follows
 * the turn's own status line, and only a turn that will end in a report gets it.
 */
export function ReportPendingSkeleton() {
  return (
    <div className="flex flex-col gap-3" data-test-report-pending>
      <ReplySkeleton />

      <ReportCardSkeleton />
    </div>
  );
}

/**
 * Stands in for Luna's whole answer when a conversation is opened, laid out like
 * the report message that will replace it: the status line, the reply, the card
 * and three suggestion chips. It is the one thing a screen reader hears while
 * waiting, as "Working…".
 */
export function AssistantSkeleton() {
  return (
    <div
      className="flex min-w-0 flex-col gap-3"
      role="status"
      aria-live="polite"
      data-test-assistant-skeleton
    >
      <span className="sr-only">{akMT('reportModule.chat.thinking')}</span>

      <div className="flex h-5 items-center gap-1.5">
        <AkSkeleton variant="circular" className="size-3.5" />

        <AkSkeleton className="h-3 w-28" />
      </div>

      <ReplySkeleton />

      <ReportCardSkeleton />

      <div className="flex gap-2">
        <AkSkeleton variant="circular" className="h-8 w-28" />

        <AkSkeleton variant="circular" className="h-8 w-40" />

        <AkSkeleton variant="circular" className="h-8 w-44" />
      </div>
    </div>
  );
}

/**
 * Stands in for a conversation being opened: the reader's message, then Luna's
 * answer.
 */
export function ConversationSkeleton() {
  return (
    <Fragment>
      <div className="flex justify-end">
        <AkSkeleton variant="circular" className="h-10 w-72 rounded-2xl" />
      </div>

      <AssistantSkeleton />
    </Fragment>
  );
}
