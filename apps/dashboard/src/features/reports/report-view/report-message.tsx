import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import NoApisCaptured from '@irene/ui/svgs/no-apis-captured.svg?react';

interface ReportMessageProps {
  title: string;
  body: string;
  /** `page` fills the 500px Irene gives its error screen; `inline` fits a card or a table. */
  size?: 'page' | 'inline';
  /** A data attribute to mark this state by, for tests. */
  testId?: string;
  /** Anything under the text, such as a way to retry. */
  children?: ReactNode;
  className?: string;
}

/**
 * Every error and empty state of a report, drawn as Irene draws its report
 * preview's error screen: the "no APIs captured" illustration, a heading, and
 * a line of text no wider than 400px, centred in a column.
 *
 * @param props.title - The heading (Irene's `h5`).
 * @param props.body - The text under it.
 * @param props.size - A full 500px screen, or one that sizes to its content.
 * @param props.testId - A data attribute to mark this state by.
 * @param props.children - Anything under the text.
 * @param props.className - Extra classes for the column.
 */
export function ReportMessage({
  title,
  body,
  size = 'page',
  testId,
  children,
  className,
}: Readonly<ReportMessageProps>) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center px-6 text-center',
        size === 'page' ? 'h-125' : 'py-8',
        className
      )}
      data-test-report-message
      {...(testId ? { [testId]: '' } : {})}
    >
      <NoApisCaptured className={cn('mt-3', size === 'inline' && 'h-28 w-auto')} aria-hidden />

      <div className="mt-3 flex flex-col items-center gap-1">
        <AkTypography variant="h5" align="center" tag="h2">
          {title}
        </AkTypography>

        <AkTypography align="center" className="max-w-100">
          {body}
        </AkTypography>
      </div>

      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
