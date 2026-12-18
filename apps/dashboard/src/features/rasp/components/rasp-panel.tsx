import type { ReactNode } from 'react';

import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** Props for `RaspPanel`. */
interface RaspPanelProps {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A titled card holding one part of a page: a table, a set of facts, a form.
 *
 * Its body is flush, so a table runs edge to edge as the design draws it;
 * anything else goes in a `RaspPanelBody`, which pads it.
 *
 * @param props.title - The panel's heading, an `h2`.
 * @param props.note - A short muted line beside the title, e.g. where the rows come from.
 * @param props.actions - Controls at the trailing edge of the header.
 * @param props.children - The body.
 * @param props.className - Classes for the card, e.g. to place it in a grid.
 */
export function RaspPanel({ title, note, actions, children, className }: Readonly<RaspPanelProps>) {
  return (
    <section
      className={cn(
        'min-w-0 overflow-hidden rounded-lg border border-border bg-background',
        className
      )}
      data-test-rasp-panel
    >
      <div
        className="
          flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3
        "
      >
        <div className="flex min-w-0 flex-wrap items-baseline gap-3">
          <AkTypography tag="h2" variant="subtitle1" data-test-rasp-panel-title>
            {title}
          </AkTypography>

          {note && (
            <AkTypography tag="span" variant="body2" color="textSecondary">
              {note}
            </AkTypography>
          )}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {children}
    </section>
  );
}

/**
 * The padded body of a `RaspPanel`, for anything but a flush table.
 *
 * @param props.children - The content, stacked.
 * @param props.className - Classes for the body, e.g. to lay it out as a grid.
 */
export function RaspPanelBody({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  return <div className={cn('flex flex-col gap-4 p-4', className)}>{children}</div>;
}
