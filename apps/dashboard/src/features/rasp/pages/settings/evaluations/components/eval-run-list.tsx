import dayjs from 'dayjs';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { ApiRaspEvalRunRow } from '@irene/api/services/rasp';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspTag } from '@/features/rasp/components/rasp-status-chip';

/** Props for `RaspEvalRunList`. */
interface RaspEvalRunListProps {
  runs: ApiRaspEvalRunRow[];
  selectedId: string;
  nextCursor: string | null;
  onSelect: (runId: string) => void;
  onNextPage: (cursor: string) => void;
}

/**
 * The imported runs of a page, each a card that opens the run: its id, source
 * kind and evidence level, its day, environment and commit, and its summary.
 *
 * @param props.runs - The runs of this page.
 * @param props.selectedId - The run open beside the list, empty for none.
 * @param props.nextCursor - Where the next page starts, null on the last.
 * @param props.onSelect - Called with the run chosen.
 * @param props.onNextPage - Called with the next page's cursor.
 */
export function RaspEvalRunList({
  runs,
  selectedId,
  nextCursor,
  onSelect,
  onNextPage,
}: Readonly<RaspEvalRunListProps>) {
  if (runs.length === 0) {
    return (
      <RaspEmptyState
        title={akMT('rasp.settings.evals.runs.emptyTitle')}
        hint={akMT('rasp.settings.evals.runs.emptyHint')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3" data-test-rasp-eval-runs>
      {runs.map((run) => (
        <button
          key={run.id}
          type="button"
          aria-pressed={run.id === selectedId}
          onClick={() => onSelect(run.id)}
          className={cn(
            `
              flex cursor-pointer flex-col gap-1 rounded-lg border bg-background p-4 text-left
              focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none
            `,
            run.id === selectedId ? 'border-primary' : 'border-border'
          )}
          data-test-rasp-eval-run={run.id}
        >
          <span className="flex flex-wrap items-center gap-2">
            <AkTypography tag="span" variant="body2" fontWeight="bold" className="font-mono">
              {run.externalRunId}
            </AkTypography>

            <RaspTag label={run.sourceKind} />

            <RaspTag label={run.evidenceLevel} />
          </span>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.settings.evals.runs.line', {
              day: dayjs(run.runDate).isValid()
                ? dayjs(run.runDate).format('D MMM YYYY')
                : run.runDate,
              environment: run.environmentCode ?? '?',
              commit: run.targetCoreCommit?.slice(0, 12) ?? akMT('rasp.settings.evals.notNamed'),
            })}
          </AkTypography>

          <AkTypography tag="span" variant="body2">
            {run.summary}
          </AkTypography>
        </button>
      ))}

      {nextCursor && (
        <div>
          <AkButton
            variant="outlined"
            color="neutral"
            onClick={() => onNextPage(nextCursor)}
            data-test-rasp-eval-next
          >
            {akMT('rasp.settings.evals.runs.nextPage')}
            <AkIcon name="material-symbols:arrow-forward" />
          </AkButton>
        </div>
      )}
    </div>
  );
}
