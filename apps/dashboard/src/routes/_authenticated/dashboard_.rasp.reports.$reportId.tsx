import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspReportPage } from '@/features/rasp';

/* One report and its latest period. */
export const Route = createFileRoute('/_authenticated/dashboard_/rasp/reports/$reportId')({
  staticData: { pageTitle: () => akMT('rasp.reports.title') },
  component: function ReportRoute() {
    const { reportId } = Route.useParams();

    return <RaspReportPage key={reportId} reportId={reportId} />;
  },
});
