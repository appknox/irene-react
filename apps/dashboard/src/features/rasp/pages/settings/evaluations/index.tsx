import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import type { ApiRaspEvalRunsFilter } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspEvalRunsOptions } from '@/features/rasp/queries/settings';

import { RaspEvalFilters } from './components/eval-filters';
import { RaspEvalRunDetail } from './components/eval-run-detail';
import { RaspEvalRunList } from './components/eval-run-list';

/**
 * Evaluations: the organization's imported eval runs, filtered by the record's
 * own dimensions, and the run chosen with its timeline and cases.
 *
 * Every verdict traces to the published record it came from; a bench that
 * could not perform an attack is not prevention, and an unmeasured effect is
 * not zero. The importer, a trusted command-line job, is the only writer, so
 * the page only reads.
 */
export function RaspEvaluationsPage() {
  const organizationId = useRaspOrganizationId();
  const [filters, setFilters] = useState<ApiRaspEvalRunsFilter>({});
  const [selectedId, setSelectedId] = useState('');
  const runs = useQuery(raspEvalRunsOptions(organizationId, filters));

  return (
    <>
      <AkAlert variant="info" role="note" data-test-rasp-eval-honesty>
        <AkAlertDescription>{akMT('rasp.settings.evals.honesty')}</AkAlertDescription>
      </AkAlert>

      <section
        aria-label={akMT('rasp.settings.evals.filters.title')}
        className="rounded-lg border border-border bg-background"
      >
        <RaspEvalFilters onSearch={setFilters} />
      </section>

      {runs.isPending && <RaspLoadingState />}

      {runs.isError && <RaspErrorState error={runs.error} onRetry={() => void runs.refetch()} />}

      {runs.isSuccess && (
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-[1_1_360px]">
            <RaspEvalRunList
              runs={runs.data.items}
              selectedId={selectedId}
              nextCursor={runs.data.nextCursor}
              onSelect={setSelectedId}
              onNextPage={(cursor) => setFilters({ ...filters, cursor })}
            />
          </div>

          <div className="min-w-0 flex-[2_1_520px]">
            {selectedId ? (
              <RaspEvalRunDetail key={selectedId} runId={selectedId} />
            ) : (
              <div className="rounded-lg border border-border bg-background">
                <RaspEmptyState
                  title={akMT('rasp.settings.evals.runs.selectTitle')}
                  hint={akMT('rasp.settings.evals.runs.selectHint')}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
