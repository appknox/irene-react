import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkProgressLinear } from '@irene/ui/ak-progress-linear';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspQuarantineSummary } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { raspQuarantineReasons, raspQuarantineTotal } from '@/features/rasp/pages/quarantine/utils';
import { formatRaspCount } from '@/features/rasp/utils/format';

/**
 * The refusals by reason, each with its share of them all, so how many clones
 * were seen is answerable from this panel alone.
 *
 * @param props.summary - The quarantine summary.
 */
export function RaspQuarantineByReason({
  summary,
}: Readonly<{ summary: UseQueryResult<ApiRaspQuarantineSummary> }>) {
  const reasons = raspQuarantineReasons(summary.data);
  const total = raspQuarantineTotal(summary.data);

  return (
    <RaspPanel
      title={akMT('rasp.installs.quarantine.byReason')}
      note={akMT('rasp.installs.quarantine.byReasonNote')}
    >
      {summary.isPending && <RaspLoadingState />}

      {summary.isError && (
        <RaspErrorState error={summary.error} onRetry={() => void summary.refetch()} />
      )}

      {summary.isSuccess && (
        <RaspPanelBody>
          {reasons.length === 0 && (
            <AkTypography variant="body2" color="textSecondary">
              {akMT('rasp.installs.quarantine.byReasonEmpty')}
            </AkTypography>
          )}

          {reasons.map(([reason, count]) => (
            <div key={reason} className="flex flex-col gap-1" data-test-rasp-quarantine-reason>
              <div className="flex items-center justify-between gap-2">
                <AkTypography
                  tag="span"
                  variant="body2"
                  color="textSecondary"
                  className="font-mono"
                >
                  {reason}
                </AkTypography>

                <AkTypography tag="span" variant="body2" fontWeight="bold">
                  {formatRaspCount(count)}
                </AkTypography>
              </div>

              <AkProgressLinear
                value={total > 0 ? (count / total) * 100 : 0}
                label={akMT('rasp.installs.quarantine.reasonShare', { reason, count, total })}
              />
            </div>
          ))}

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.installs.quarantine.cloneQuestion')}
          </AkTypography>
        </RaspPanelBody>
      )}
    </RaspPanel>
  );
}
