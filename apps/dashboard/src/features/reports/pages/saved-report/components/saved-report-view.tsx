import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { Fragment, useRef, useState } from 'react';

import { SavedReportService, type ApiSavedReport } from '@irene/api/services/saved-report';
import { unlessRateLimited } from '@irene/api/utils/errors';
import { formatDateTime, formatRelativeTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { akNotify } from '@irene/ui/notify';

import {
  ReportDataMeta,
  ReportHeader,
  type ReportSaveState,
} from '@/features/reports/components/report-view/report-header';

import {
  savedReportKeys,
  savedReportPreviewOptions,
} from '@/features/reports/queries/saved-reports';

import { DeleteReportDialog } from '@/features/reports/components/delete-report-dialog';
import { DownloadDrawer } from '@/features/reports/components/report-view/download-drawer';
import { MoreMenu } from '@/features/reports/components/report-view/more-menu';
import { ReportBody } from '@/features/reports/components/report-view/report-body';
import { SaveChangesDrawer } from '@/features/reports/components/report-view/save-changes-drawer';
import { SaveReportDrawer } from '@/features/reports/components/report-view/save-report-drawer';
import { UnsavedChangesGuard } from '@/features/reports/components/report-view/unsaved-changes-guard';
import { useReportView } from '@/features/reports/hooks/report-view/use-report-view';
import { REPORT_NAME_MAX_LENGTH } from '@/features/reports/schemas/report-name';
import { reportPageSearchSchema } from '@/features/reports/schemas/report-page';
import { getLunaErrorMessage } from '@/features/reports/utils/report-data';
import { getFreeReportName } from '@/features/reports/utils/report-view/state';

import { RenameReport } from './rename-report';

const savedReportRoute = getRouteApi('/_authenticated/dashboard_/reports/saved/$savedReportId');

/** Which drawer or dialog is open over the report. */
type Overlay = 'saveChanges' | 'saveAsNew' | 'delete' | null;

/**
 * A saved report: the generated table and chart in the saved columns and
 * filters, with every change measured against the saved version.
 *
 * Changes can be saved over the report or as a new one, discarded, or kept
 * while leaving only after confirming. The report runs live each time it is
 * opened, so its rows are as of today. The table's page is the route's search
 * params, and moving it is not leaving the report.
 *
 * @param props.report - The report.
 */
export function SavedReportView({ report }: Readonly<{ report: ApiSavedReport }>) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const pageSearch = savedReportRoute.useSearch();
  const navigateSearch = savedReportRoute.useNavigate();

  const view = useReportView(report.columns, report.view_config, {
    page: pageSearch,
    onPageChange: (next) => void navigateSearch({ search: reportPageSearchSchema.parse(next) }),
  });

  /* Set just before this page navigates away itself (after a copy or a delete), so the guard lets it go. */
  const isLeavingOnPurpose = useRef(false);

  const page = useQuery(savedReportPreviewOptions(report.id, view.page, view.filterSections));

  const keep = (saved: ApiSavedReport) => {
    queryClient.setQueryData(savedReportKeys.detail(saved.id), saved);
    void queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });
  };

  const pin = useMutation({
    mutationFn: () => SavedReportService.updateSavedReport(report.id, { pinned: !report.pinned }),
    onSuccess: keep,
    onError: unlessRateLimited((error) => akNotify.error(getLunaErrorMessage(error))),
  });

  const openCopy = (saved: ApiSavedReport) => {
    keep(saved);
    isLeavingOnPurpose.current = true;

    akNotify.success(akMT('reportModule.view.savedAsNew'), {
      description: akMT('reportModule.view.reportSavedBody', { name: saved.name }),
    });

    void navigate({
      to: '/dashboard/reports/saved/$savedReportId',
      params: { savedReportId: saved.id },
    });
  };

  const saveState: ReportSaveState = view.isChanged
    ? { kind: 'changed', summary: view.changesInWords }
    : { kind: 'saved', when: formatRelativeTime(report.updated_on) };

  return (
    <div className="flex min-h-full flex-col" data-test-saved-report-page>
      <ReportHeader
        crumb={report.name}
        parent={{ label: akMT('reportModule.savedReports.title'), to: '/dashboard/reports/saved' }}
        title={<RenameReport report={report} />}
        /* What the report holds, as on the page it was saved from; a report generated without one shows the question. */
        query={report.description || report.query}
        saveState={saveState}
        meta={<ReportDataMeta updatedAt={formatDateTime(report.updated_on, 'dateTime')} />}
        actions={
          <Fragment>
            {view.isChanged ? (
              <AkButton
                variant="outlined"
                color="neutral"
                leftIcon={<AkIcon name="material-symbols:bookmark-outline" />}
                onClick={() => setOverlay('saveChanges')}
                data-test-save-changes
              >
                {akMT('reportModule.view.saveChanges')}
              </AkButton>
            ) : (
              <AkButton
                variant="outlined"
                color="neutral"
                disabled
                leftIcon={<AkIcon name="material-symbols:check" />}
              >
                {akMT('reportModule.view.saved')}
              </AkButton>
            )}

            <DownloadDrawer
              defaultType={null}
              disabled={!page.data || page.data.pagination.count === 0}
              getUrl={(type) =>
                SavedReportService.getSavedReportDownloadUrl(report.id, {
                  report_type: type,
                  columns: view.columns
                    .filter((column) => column.selected)
                    .map((column) => column.field),
                  filter_details: view.filterSections,
                })
              }
            />

            <MoreMenu
              isChanged={view.isChanged}
              onSaveAsNew={() => setOverlay('saveAsNew')}
              onDiscard={() => {
                view.discard();
                akNotify.success(akMT('reportModule.view.changesDiscarded'));
              }}
              saved={{
                isPinned: report.pinned,
                onTogglePin: () => pin.mutate(),
                onDelete: () => setOverlay('delete'),
              }}
            />
          </Fragment>
        }
      />

      <ReportBody
        preview={page.data}
        isLoading={page.isPending}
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

      <SaveChangesDrawer
        open={overlay === 'saveChanges'}
        onOpenChange={(open) => setOverlay(open ? 'saveChanges' : null)}
        reportName={report.name}
        whatChanged={view.changesInWords}
        copyName={getFreeReportName(report.name, [report.name], REPORT_NAME_MAX_LENGTH)}
        update={() =>
          SavedReportService.updateSavedReport(report.id, { view_config: view.viewConfig })
        }
        saveAsNew={(name) =>
          SavedReportService.copySavedReport(report.id, { name, view_config: view.viewConfig })
        }
        onSaved={(saved, asNew) => {
          if (asNew) {
            openCopy(saved);

            return;
          }

          keep(saved);
          view.discard();
          akNotify.success(akMT('reportModule.view.reportUpdated'));
        }}
      />

      <SaveReportDrawer
        open={overlay === 'saveAsNew'}
        onOpenChange={(open) => setOverlay(open ? 'saveAsNew' : null)}
        title={akMT('reportModule.view.saveAsNew')}
        submitLabel={akMT('reportModule.view.saveAsNew')}
        defaultName={getFreeReportName(report.name, [report.name], REPORT_NAME_MAX_LENGTH)}
        save={(name) =>
          SavedReportService.copySavedReport(report.id, { name, view_config: view.viewConfig })
        }
        onSaved={openCopy}
      />

      <DeleteReportDialog
        report={report}
        open={overlay === 'delete'}
        onOpenChange={(open) => setOverlay(open ? 'delete' : null)}
        onDeleted={() => {
          isLeavingOnPurpose.current = true;
          void navigate({ to: '/dashboard/reports/generate' });
        }}
      />

      <UnsavedChangesGuard
        shouldBlock={() => view.isChanged && !isLeavingOnPurpose.current}
        reportName={report.name}
        onSaveAndLeave={() => setOverlay('saveChanges')}
      />
    </div>
  );
}
