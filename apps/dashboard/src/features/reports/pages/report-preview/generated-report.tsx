import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { Fragment, useState } from 'react';

import { ReportService, type ApiReport } from '@irene/api/services/report';
import { SavedReportService } from '@irene/api/services/saved-report';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { akNotify } from '@irene/ui/notify';

import {
  ReportDataMeta,
  ReportHeader,
} from '@/features/reports/components/report-view/report-header';

import { DownloadDrawer } from '@/features/reports/components/report-view/download-drawer';
import { EditableTitle } from '@/features/reports/components/report-view/editable-title';
import { MoreMenu } from '@/features/reports/components/report-view/more-menu';
import { ReportBody } from '@/features/reports/components/report-view/report-body';
import { SaveReportDrawer } from '@/features/reports/components/report-view/save-report-drawer';
import { FIRST_PAGE, useReportView } from '@/features/reports/hooks/report-view/use-report-view';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { reportPreviewOptions } from '@/features/reports/queries/reports';
import { savedReportKeys, savedReportsOptions } from '@/features/reports/queries/saved-reports';
import { REPORT_NAME_MAX_LENGTH } from '@/features/reports/schemas/report-name';
import { reportPageSearchSchema } from '@/features/reports/schemas/report-page';
import { getLunaErrorMessage } from '@/features/reports/utils/report-data';
import { getFreeReportName } from '@/features/reports/utils/report-view/state';

const previewRoute = getRouteApi('/_authenticated/dashboard_/reports/preview/$reportId');

/**
 * A generated report: its table and chart, with columns, filters, download
 * and Save. Charts and Save are left out where the mode does not grant them. Its rows are read live from its plan.
 *
 * Saving keeps the columns and filters on screen, then opens the saved report.
 * The table's page is the route's search params.
 *
 * @param props.report - The report.
 */
export function GeneratedReport({ report }: Readonly<{ report: ApiReport }>) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSaving, setIsSaving] = useState(false);
  /* The first page brings the report's columns; with the view untouched it is the same request as the table's. */
  const preview = useQuery(reportPreviewOptions(report.id, FIRST_PAGE, []));
  const pageSearch = previewRoute.useSearch();
  const navigateSearch = previewRoute.useNavigate();

  const view = useReportView(preview.data?.columns, null, {
    page: pageSearch,
    onPageChange: (next) => void navigateSearch({ search: reportPageSearchSchema.parse(next) }),
  });

  const page = useQuery(reportPreviewOptions(report.id, view.page, view.filterSections));
  const { can } = useReportingCapabilities();
  const canSave = can('save');
  const savedNames = useQuery({ ...savedReportsOptions(), enabled: canSave });
  /* The report's own detail names it from the first paint, as it does the description; the table's answer, when it comes, is the same name. */
  const generatedTitle = page.data?.title ?? preview.data?.title ?? report.title;
  /* A name typed over the title stays on this page only, and is the name offered on Save. */
  const [renamed, setRenamed] = useState<string | null>(null);
  const title = renamed ?? generatedTitle;
  const isChanged = view.isChanged || renamed !== null;

  const defaultName =
    renamed ??
    getFreeReportName(
      title || report.title,
      (savedNames.data?.items ?? []).map((saved) => saved.name),
      REPORT_NAME_MAX_LENGTH
    );

  return (
    <div className="flex min-h-full flex-col" data-test-generated-report>
      <ReportHeader
        crumb={akMT('reportModule.reportGenerated')}
        title={<EditableTitle value={title} onRename={setRenamed} />}
        query={report.description}
        saveState={canSave ? { kind: 'notSaved' } : undefined}
        meta={
          page.data && (
            <ReportDataMeta
              updatedAt={formatDateTime(new Date(page.dataUpdatedAt).toISOString(), 'time')}
            />
          )
        }
        actions={
          <Fragment>
            {canSave && (
              <AkButton
                variant="outlined"
                color="neutral"
                disabled={!page.data}
                leftIcon={<AkIcon name="material-symbols:bookmark-outline" />}
                onClick={() => setIsSaving(true)}
                data-test-save-report
              >
                {akMT('reportModule.savedReports.saveReport')}
              </AkButton>
            )}

            <DownloadDrawer
              defaultType={report.report_type}
              disabled={!page.data || page.data.pagination.count === 0}
              getUrl={(type) =>
                ReportService.getReportDownloadUrl(report.id, {
                  report_type: type,
                  columns: view.columns
                    .filter((column) => column.selected)
                    .map(({ field, label }) => ({ field, label })),
                  filter_details: view.filterSections,
                })
              }
            />

            <MoreMenu
              isChanged={isChanged}
              onSaveAsNew={canSave ? () => setIsSaving(true) : undefined}
              onDiscard={() => {
                view.discard();
                setRenamed(null);
                akNotify.success(akMT('reportModule.view.changesDiscarded'));
              }}
            />
          </Fragment>
        }
      />

      <ReportBody
        preview={page.data}
        isLoading={preview.isPending}
        isPageLoading={page.isPending || page.isPlaceholderData}
        error={page.isError ? getLunaErrorMessage(page.error, akMT('pleaseTryAgain')) : null}
        columnsChanged={
          view.changes.hiddenColumns > 0 || view.changes.shownColumns > 0 || view.changes.reordered
        }
        columns={view.columns}
        filters={view.filters}
        page={view.page}
        charts={view.charts}
        onChartChange={view.setChart}
        onColumnsChange={view.setColumns}
        onColumnsReset={view.resetColumns}
        onFiltersApply={view.applyFilters}
        onPage={view.setPage}
      />

      {canSave && (
        <SaveReportDrawer
          open={isSaving}
          onOpenChange={setIsSaving}
          title={akMT('reportModule.savedReports.saveReport')}
          submitLabel={akMT('reportModule.savedReports.saveReport')}
          defaultName={defaultName}
          save={(name) =>
            SavedReportService.saveReport({ report: report.id, name, view_config: view.viewConfig })
          }
          onSaved={(saved) => {
            queryClient.setQueryData(savedReportKeys.detail(saved.id), saved);
            void queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });

            akNotify.success(akMT('reportModule.view.reportSaved'), {
              description: akMT('reportModule.view.reportSavedBody', { name: saved.name }),
            });

            void navigate({
              to: '/dashboard/reports/saved/$savedReportId',
              params: { savedReportId: saved.id },
            });
          }}
        />
      )}
    </div>
  );
}
