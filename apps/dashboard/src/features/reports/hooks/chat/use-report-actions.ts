import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ReportService } from '@irene/api/services/report';
import { SavedReportService, type ApiSavedReport } from '@irene/api/services/saved-report';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { FIRST_PAGE, useReportView } from '@/features/reports/hooks/report-view/use-report-view';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { reportPreviewOptions } from '@/features/reports/queries/reports';
import { savedReportKeys, savedReportsOptions } from '@/features/reports/queries/saved-reports';
import { REPORT_NAME_MAX_LENGTH } from '@/features/reports/schemas/report-name';
import { getFreeReportName } from '@/features/reports/utils/report-view/state';

/**
 * What can be done with the report a turn produced, as the chat offers it:
 * save it under a name, or download it as a file, with the view it opened in.
 *
 * Both reuse the report view's own drawers and endpoints; the saved report
 * stays where it is and the conversation carries on.
 *
 * @param reportId - The report.
 * @param query - The words the report was asked for in, which name it when it has no title.
 * @param page - The page of rows to read; a card that shows a few rows reads only those.
 * @returns The first page, whether saving is open to the account, a name to save under, and the two actions.
 */
export function useReportActions(
  reportId: number,
  query: string,
  page: { limit: number; offset: number } = FIRST_PAGE
) {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState<ApiSavedReport | null>(null);
  const preview = useQuery(reportPreviewOptions(reportId, page, []));
  const view = useReportView(preview.data?.columns);
  const { can } = useReportingCapabilities();
  const savedNames = useQuery({ ...savedReportsOptions(), enabled: can('save') });

  const defaultName = getFreeReportName(
    preview.data?.title || query,
    (savedNames.data?.items ?? []).map((report) => report.name),
    REPORT_NAME_MAX_LENGTH
  );

  return {
    preview,
    view,
    saved,
    defaultName,
    save: (name: string) =>
      SavedReportService.saveReport({ report: reportId, name, view_config: view.viewConfig }),
    onSaved: (report: ApiSavedReport) => {
      setSaved(report);
      queryClient.setQueryData(savedReportKeys.detail(report.id), report);
      void queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });

      akNotify.success(akMT('reportModule.view.reportSaved'), {
        description: akMT('reportModule.view.reportSavedBody', { name: report.name }),
      });
    },
    getDownloadUrl: (type: 'csv' | 'xlsx') =>
      ReportService.getReportDownloadUrl(reportId, {
        report_type: type,
        columns: view.columns
          .filter((column) => column.selected)
          .map(({ field, label }) => ({ field, label })),
        filter_details: view.filterSections,
      }),
  };
}
