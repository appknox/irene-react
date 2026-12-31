import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { RaspService, type ApiRaspReportRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRouterLink } from '@irene/ui/ak-router-link';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { akNotify } from '@irene/ui/notify';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspErrorState } from '@/features/rasp/components/rasp-states';
import { RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspReportOptions } from '@/features/rasp/queries/reports';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { saveAs } from '@/features/rasp/utils/save-as';

import { NotEmailedNotice } from './components/not-emailed-notice';
import { PeriodCards } from './components/period-cards';
import { ReportFormDrawer } from './components/report-form';
import { ReportMenu } from './components/report-menu';
import { ReportApps, ReportRecipients } from './components/reports-table';
import { scheduleText } from './utils';

/** The way back to the list, above the report's name. */
const trail = (name: string) => [
  {
    title: akMT('rasp.reports.title'),
    link: <AkRouterLink to="/dashboard/rasp/reports">{akMT('rasp.reports.title')}</AkRouterLink>,
  },
  { title: name },
];

/** The report's name, schedule and actions. Any member may download it. */
function ReportHeader({
  report,
  onEdit,
}: Readonly<{ report: ApiRaspReportRow; onEdit: () => void }>) {
  const organizationId = useRaspOrganizationId();
  const canWrite = useRaspCan('policy:write');
  const navigate = useNavigate();

  const download = useMutation({
    mutationFn: () => RaspService.downloadReport(organizationId, report.id),
    onSuccess: (file) => {
      saveAs(file, `${report.name}.csv`);
      akNotify.success(akMT('rasp.reports.done.downloaded'));
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  return (
    <RaspSectionHeader
      breadcrumbs={trail(report.name)}
      title={report.name}
      meta={
        <>
          {report.paused && <RaspTag label={akMT('rasp.reports.paused')} />}
          <ReportApps appIds={report.appIds} />

          <span aria-hidden>·</span>

          <span>{scheduleText(report)}</span>

          <span aria-hidden>·</span>

          <ReportRecipients recipients={report.recipients} />
        </>
      }
      actions={
        <>
          {canWrite && (
            <AkButton variant="outlined" color="neutral" onClick={onEdit}>
              {akMT('rasp.reports.actions.edit')}
            </AkButton>
          )}

          <AkButton loading={download.isPending} onClick={() => download.mutate()}>
            <AkIcon name="material-symbols:download" />
            {akMT('rasp.reports.actions.download')}
          </AkButton>

          {canWrite && (
            <ReportMenu
              report={report}
              onDeleted={() => void navigate({ to: '/dashboard/rasp/reports' })}
            />
          )}
        </>
      }
    />
  );
}

/**
 * One report: its schedule, what is done to it, and what it says about the
 * latest period that ended.
 *
 * @param props.reportId - The report, from the route.
 */
export function RaspReportPage({ reportId }: Readonly<{ reportId: string }>) {
  const report = useQuery(raspReportOptions(useRaspOrganizationId(), reportId));
  const [isEditing, setIsEditing] = useState(false);

  if (report.isError && !report.data) {
    return (
      <RaspPage>
        <RaspSectionHeader
          breadcrumbs={trail(akMT('rasp.reports.columns.report'))}
          title={akMT('rasp.reports.columns.report')}
        />

        <RaspErrorState error={report.error} onRetry={() => void report.refetch()} />
      </RaspPage>
    );
  }

  return (
    <RaspPage>
      {report.data ? (
        <ReportHeader report={report.data} onEdit={() => setIsEditing(true)} />
      ) : (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">{akMT('rasp.reports.loading')}</span>

          <AkSkeleton className="h-5 w-40" />

          <AkSkeleton className="h-8 w-72" />

          <AkSkeleton className="h-5 w-96" />
        </div>
      )}

      <NotEmailedNotice />

      <PeriodCards reportId={reportId} />

      {report.data && (
        <ReportFormDrawer
          isOpen={isEditing}
          report={report.data}
          onClose={() => setIsEditing(false)}
          onSaved={() => setIsEditing(false)}
        />
      )}
    </RaspPage>
  );
}
