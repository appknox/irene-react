import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import type { ApiRaspReportRow } from '@irene/api/services/rasp';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspReportsOptions } from '@/features/rasp/queries/reports';

import { NotEmailedNotice } from './components/not-emailed-notice';
import { ReportFormDrawer } from './components/report-form';
import { ReportsTable, ReportsTableSkeleton } from './components/reports-table';

/**
 * Every report, and the panel that schedules or edits one. A report that was
 * just scheduled opens. Any member reads the reports; changing one is offered
 * to a member who may write policy, as rasp-api requires.
 */
export function RaspReportsPage() {
  const reports = useQuery(raspReportsOptions(useRaspOrganizationId()));
  const canWrite = useRaspCan('policy:write');
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [edited, setEdited] = useState<ApiRaspReportRow>();

  const rows = reports.data ?? [];
  const isEmpty = reports.isSuccess && rows.length === 0;

  const edit = (report: ApiRaspReportRow | undefined) => {
    setEdited(report);
    setIsFormOpen(true);
  };

  const schedule = canWrite && (
    <AkButton onClick={() => edit(undefined)} data-test-rasp-schedule-report>
      <AkIcon name="material-symbols:add" />
      {akMT('rasp.reports.schedule')}
    </AkButton>
  );

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.reports.title')}
        subtitle={akMT('rasp.reports.subtitle')}
        actions={!isEmpty && schedule}
      />

      <NotEmailedNotice />

      <section className="overflow-hidden rounded-lg border border-border bg-background">
        {reports.isPending && <ReportsTableSkeleton canWrite={canWrite} />}

        {reports.isError && !reports.data && (
          <RaspErrorState error={reports.error} onRetry={() => void reports.refetch()} />
        )}

        {isEmpty && (
          <RaspEmptyState
            title={akMT('rasp.reports.emptyTitle')}
            hint={akMT('rasp.reports.emptyHint')}
            action={schedule}
          />
        )}

        {rows.length > 0 && <ReportsTable reports={rows} canWrite={canWrite} onEdit={edit} />}
      </section>

      <ReportFormDrawer
        isOpen={isFormOpen}
        report={edited}
        onClose={() => setIsFormOpen(false)}
        onSaved={({ id }) => {
          setIsFormOpen(false);

          if (!edited) {
            void navigate({ to: '/dashboard/rasp/reports/$reportId', params: { reportId: id } });
          }
        }}
      />
    </RaspPage>
  );
}
