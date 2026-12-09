import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface AnalyticsCardProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  isFlush?: boolean;
}

/**
 * The panel every figure on this page sits in: a heading, and the figure below it.
 *
 * One component rather than one per panel, so the page reads as a set rather
 * than four boxes that happen to be near each other.
 *
 * The heading sits on the same side margin as what it heads, so a title, the
 * line explaining it and the figure below all start on one edge.
 *
 * @param props.title - What the panel shows.
 * @param props.subtitle - How to read the figure, for a panel that needs saying.
 * @param props.actions - Controls for the panel, opposite the heading.
 * @param props.children - The figure itself.
 * @param props.className - Laid out by the page.
 * @param props.isFlush - Whether the figure runs to the card's edges, as a table does.
 */
export function AnalyticsCard({
  title,
  subtitle,
  actions,
  children,
  className,
  isFlush = false,
}: Readonly<AnalyticsCardProps>) {
  return (
    <section
      className={cn(
        'flex min-w-0 flex-col rounded-sm border border-border bg-background shadow-3',
        className
      )}
      data-test-analytics-card
    >
      <header
        className="
          flex min-h-11 flex-wrap items-center justify-between gap-3 border-b border-divider-strong
          px-5 py-3
        "
      >
        <div className="flex min-w-0 flex-col gap-1">
          <AkTypography variant="subtitle1" fontWeight="medium">
            {title}
          </AkTypography>

          {subtitle && (
            <AkTypography variant="body1" color="textSecondary" data-test-analytics-card-subtitle>
              {subtitle}
            </AkTypography>
          )}
        </div>

        {actions}
      </header>

      <div className={cn('flex min-h-0 flex-1 flex-col', !isFlush && 'px-5 py-4')}>{children}</div>
    </section>
  );
}
