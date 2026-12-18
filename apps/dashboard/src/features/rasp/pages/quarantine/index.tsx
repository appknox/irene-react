import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  raspQuarantineRowsOptions,
  raspQuarantineSummaryOptions,
} from '@/features/rasp/queries/installs';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RaspInstallsHeader } from '@/features/rasp/pages/installs/components/installs-header';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspQuarantineByReason } from './components/quarantine-by-reason';
import { RaspQuarantineTable } from './components/quarantine-table';
import { RaspQuarantineTiles } from './components/quarantine-tiles';
import { raspQuarantineTotal } from './utils';

/**
 * The quarantine: the clones that ran and got nothing. A re-signed build is
 * refused at first contact, and its reports are held here, never mixed into
 * the trusted stream.
 *
 * The summary and the newest 100 refusals are read on their own every 30
 * seconds, so a refusal of one leaves the other showing.
 */
export function RaspQuarantinePage() {
  const organizationId = useRaspOrganizationId();
  const summary = useQuery(raspQuarantineSummaryOptions(organizationId));
  const rows = useQuery(raspQuarantineRowsOptions(organizationId));

  const list = rows.data ?? [];
  const total = raspQuarantineTotal(summary.data);

  return (
    <RaspPage>
      <RaspInstallsHeader freshness={raspFreshnessOf(summary, rows)} />

      <AkTypography variant="body2" color="textSecondary" data-test-rasp-quarantine-intro>
        {akMT('rasp.installs.quarantine.intro')}
      </AkTypography>

      <RaspQuarantineTiles summary={summary} rows={rows} />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <RaspPanel
          title={akMT('rasp.installs.quarantine.refusedInstalls')}
          note={summary.data && akMT('rasp.installs.quarantine.panelNote', { count: total })}
        >
          {rows.isPending && <RaspLoadingState />}

          {rows.isError && (
            <RaspErrorState error={rows.error} onRetry={() => void rows.refetch()} />
          )}

          {rows.isSuccess && list.length === 0 && (
            <RaspEmptyState
              title={akMT('rasp.installs.quarantine.emptyTitle')}
              hint={akMT('rasp.installs.quarantine.emptyHint')}
            />
          )}

          {list.length > 0 && (
            <>
              <RaspQuarantineTable rows={list} />

              <AkTypography
                variant="body2"
                color="textSecondary"
                className="border-t border-border px-4 py-3"
                data-test-rasp-quarantine-shown
              >
                {akMT('rasp.installs.quarantine.shown', {
                  shown: list.length,
                  total: Math.max(total, list.length),
                })}
              </AkTypography>
            </>
          )}
        </RaspPanel>

        <div className="flex flex-col gap-4">
          <RaspQuarantineByReason summary={summary} />

          <AkAlert variant="info">
            <AkAlertDescription>
              {akMT('rasp.installs.quarantine.refusalIsProduct')}
            </AkAlertDescription>
          </AkAlert>
        </div>
      </div>
    </RaspPage>
  );
}
