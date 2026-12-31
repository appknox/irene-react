import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RASP_SCHEDULE_REPORT_ID } from '@/features/rasp/pages/integrations/anchors';
import { raspReportsOptions } from '@/features/rasp/queries/integrations';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspFreshnessOf } from '@/features/rasp/utils/freshness';

import { RaspReportsTable } from './components/reports-table';
import { RaspScheduleReportForm } from './components/schedule-report-form';

/**
 * How many reports run on each cadence.
 *
 * @param cadences - Each report's cadence.
 * @returns The count of daily, weekly and monthly reports.
 */
const countCadences = (cadences: string[]) => ({
  daily: cadences.filter((cadence) => cadence === 'daily').length,
  weekly: cadences.filter((cadence) => cadence === 'weekly').length,
  monthly: cadences.filter((cadence) => cadence === 'monthly').length,
});

/** What the footer of every rendered report says was measured, and what was not. */
const honestyRows = () => [
  {
    id: 'measured',
    label: akMT('rasp.integrations.reports.honesty.measured'),
    value: akMT('rasp.integrations.reports.honesty.measuredText'),
  },
  {
    id: 'notMeasured',
    label: akMT('rasp.integrations.reports.honesty.notMeasured'),
    value: akMT('rasp.integrations.reports.honesty.notMeasuredText'),
  },
  {
    id: 'protection',
    label: akMT('rasp.integrations.reports.honesty.protection'),
    value: akMT('rasp.integrations.reports.honesty.protectionText'),
  },
];

/**
 * The scheduled reports: how many run on each cadence and how many were never
 * sent, every report with its recipients and last send, the form that
 * schedules one, and what every report's footer says it measured.
 *
 * Any member who reads events may render a report now, which downloads it and
 * marks it sent; scheduling and deleting one are offered to a member who may
 * write policy, as rasp-api requires.
 */
export function RaspReportsPage() {
  const organizationId = useRaspOrganizationId();
  const reports = useQuery(raspReportsOptions(organizationId));
  const canWrite = useRaspCan('policy:write');

  const rows = reports.data ?? [];
  const cadences = countCadences(rows.map((report) => report.cadence));

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.integrations.reports.title')}
        subtitle={akMT('rasp.integrations.reports.subtitle')}
        freshness={raspFreshnessOf(reports)}
      />

      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.integrations.reports.scheduled')}
          isLoading={reports.isPending}
          value={formatRaspCount(rows.length)}
          footnote={akMT('rasp.integrations.reports.cadenceSummary', cadences)}
        />

        <RaspStatTile
          label={akMT('rasp.integrations.reports.neverSent')}
          isLoading={reports.isPending}
          value={formatRaspCount(rows.filter((report) => !report.lastSentAt).length)}
          footnote={akMT('rasp.integrations.reports.neverSentFootnote')}
        />
      </RaspStatTiles>

      <RaspPanel
        title={akMT('rasp.integrations.reports.panelTitle')}
        actions={
          canWrite && (
            <AkButton asChild size="sm" data-test-rasp-schedule-report-action>
              <Link to="/dashboard/rasp/reports" hash={RASP_SCHEDULE_REPORT_ID}>
                <AkIcon name="material-symbols:add" />
                {akMT('rasp.integrations.reports.schedule')}
              </Link>
            </AkButton>
          )
        }
      >
        {reports.isPending && <RaspLoadingState />}

        {reports.isError && (
          <RaspErrorState error={reports.error} onRetry={() => void reports.refetch()} />
        )}

        {reports.isSuccess && rows.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.integrations.reports.emptyTitle')}
            hint={canWrite ? akMT('rasp.integrations.reports.emptyHint') : undefined}
          />
        )}

        {rows.length > 0 && <RaspReportsTable reports={rows} canWrite={canWrite} />}
      </RaspPanel>

      {canWrite && <RaspScheduleReportForm />}

      <RaspPanel
        title={akMT('rasp.integrations.reports.honesty.title')}
        note={akMT('rasp.integrations.reports.honesty.note')}
      >
        <RaspPanelBody>
          <RaspKeyValues rows={honestyRows()} />
        </RaspPanelBody>
      </RaspPanel>
    </RaspPage>
  );
}
