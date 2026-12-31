import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { RaspThreatChange } from '@/features/rasp/pages/threats/utils';

/** One figure of a row: what it counts, the figure, how it moved and what it means. */
export interface ThreatFigure {
  id: string;
  label: string;
  value?: string;
  note?: string;
  change?: RaspThreatChange;
}

const CHANGE_COLOR = { better: 'success', worse: 'error', same: 'textSecondary' } as const;

/**
 * A row of figures with a rule between them; the rule before the first of a
 * line lies under the card's edge, however the figures wrap. A figure without a value is one
 * still being read: its label is real and the rest are bars.
 *
 * @param props.figures - The figures, in order.
 */
export function FigureCells({ figures }: Readonly<{ figures: ThreatFigure[] }>) {
  return (
    <dl className="-ml-px grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
      {figures.map(({ id, label, value, note, change }) => (
        <div
          key={id}
          className="flex min-w-0 flex-col gap-1 border-l border-border px-4 py-3"
          data-test-rasp-figure={id}
        >
          <AkTypography tag="dt" variant="body2" color="textSecondary">
            {label}
          </AkTypography>

          <dd className="flex min-w-0 flex-col gap-1">
            {value === undefined ? (
              <>
                <AkSkeleton className="my-1 h-6 w-16" />

                <AkSkeleton className="my-0.5 h-4 w-28" />
              </>
            ) : (
              <>
                <span className="flex min-w-0 flex-wrap items-baseline gap-2">
                  <AkTypography tag="span" variant="h4" breakWord data-test-rasp-figure-value>
                    {value}
                  </AkTypography>

                  {change && (
                    <AkTypography
                      tag="span"
                      variant="body2"
                      color={CHANGE_COLOR[change.tone]}
                      data-test-rasp-figure-change={change.tone}
                    >
                      {change.label}
                    </AkTypography>
                  )}
                </span>

                <AkTypography tag="span" variant="body2" color="textSecondary">
                  {note}
                </AkTypography>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
