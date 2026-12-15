import { Link, useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import { ReportCardSkeleton } from '@/features/reports/chat/components/assistant-skeleton';
import { CardCharts } from '@/features/reports/chat/components/card-charts';
import { useReportActions } from '@/features/reports/chat/use-report-actions';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { ViewToggle, type ReportViewMode } from '@/features/reports/report-view/body-toolbar';
import { downloadChart } from '@/features/reports/report-view/chart/chart-export';
import { chartTitle } from '@/features/reports/report-view/chart/chart-title';
import { DownloadDrawer } from '@/features/reports/report-view/download-drawer';
import { ReportMessage } from '@/features/reports/report-view/report-message';
import { SaveReportDrawer } from '@/features/reports/report-view/save-report-drawer';
import { formatCellValue, getLunaErrorMessage } from '@/features/reports/utils';

interface ReportCardProps {
  reportId: number;
  query: string;
  /** How many rows the report's query returned, from its turn; the preview's count stands in when it is unknown. */
  rowCount: number | null;
}

/** How many rows the card shows; the report page has the rest. */
const PREVIEW_ROWS = 5;

/** How many columns the card shows, from the report's default ones. */
const PREVIEW_COLUMNS = 4;

/** The first rows are all the card reads, however many the report has. */
const PREVIEW_PAGE = { limit: PREVIEW_ROWS, offset: 0 };

/**
 * The report a turn produced, in the conversation, as a summary: its title and
 * row count, the first few rows in the first few columns (with how many more
 * there are), and a compact chart when the report draws one and the mode
 * allows charts. Open report has the rest, and Save report keeps it where the
 * mode allows saving.
 *
 * Reports can have thousands of rows, so the card reads five and stays the same
 * height whatever the report holds; it has no pagination, popovers or scrolling.
 *
 * @param props.reportId - The report.
 * @param props.query - The words the report was asked for in.
 * @param props.rowCount - How many rows the report has, from its turn.
 */
export function ReportCard({ reportId, query, rowCount }: Readonly<ReportCardProps>) {
  const { can } = useReportingCapabilities();
  const actions = useReportActions(reportId, query, PREVIEW_PAGE);
  const { preview } = actions;
  const [chosen, setChosen] = useState<ReportViewMode | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  /* Of several charts, the one in view: Download chart saves it. */
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();

  if (preview.isPending) {
    /* The same shape the card will have, with the reply's lines above it, so nothing moves when it renders. */
    return <ReportCardSkeleton />;
  }

  if (preview.isError || !preview.data) {
    return (
      <div className="rounded-lg border border-border bg-background" data-test-report-card-error>
        <ReportMessage
          size="inline"
          title={akMT('reportModule.failedToPreview')}
          body={
            preview.isError
              ? getLunaErrorMessage(preview.error, akMT('pleaseTryAgain'))
              : akMT('pleaseTryAgain')
          }
        />
      </div>
    );
  }

  const { title, data, pagination } = preview.data;
  const total = rowCount ?? pagination.count;

  const columns = preview.data.columns
    .filter((column) => column.is_default)
    .slice(0, PREVIEW_COLUMNS);

  const charts = can('visualize')
    ? preview.data.charts.filter((candidate) => candidate.data.length > 0)
    : [];

  const chart = charts[slide] ?? charts[0];
  const active: ReportViewMode = chosen ?? (chart ? 'chart' : 'table');
  const hasDefaultFilters = preview.data.filter_details.some((section) => section.has_filters);
  const hidden = Math.max(total - data.length, 0);

  return (
    <section
      aria-label={akMT('reportModule.chat.reportLabel', { title })}
      className="overflow-hidden rounded-lg border border-border bg-background"
      data-test-report-card
    >
      <div>
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <span
            className="
              flex size-7.5 shrink-0 items-center justify-center rounded-md border border-border
            "
          >
            <AkIcon name="material-symbols:bar-chart" className="text-foreground-muted" />
          </span>

          <div className="flex min-w-0 flex-1 flex-col">
            <AkTypography fontWeight="medium" className="truncate" data-test-report-card-title>
              {title}
            </AkTypography>
          </div>

          {chart && <ViewToggle value={active} onChange={setChosen} />}

          <AkMenu>
            <AkTooltip title={akMT('reportModule.view.moreActions')}>
              <AkMenuTrigger asChild>
                <AkIconButton
                  variant="outlined"
                  size="small"
                  className="shrink-0"
                  aria-label={akMT('reportModule.view.moreActions')}
                  data-test-report-card-more
                >
                  <AkIcon name="material-symbols:more-vert" />
                </AkIconButton>
              </AkMenuTrigger>
            </AkTooltip>

            {/* Focus is not handed back to the trigger: the drawer just opened keeps it. */}
            <AkMenuContent align="end" onCloseAutoFocus={(event) => event.preventDefault()}>
              {can('save') &&
                (actions.saved ? (
                  <AkMenuItem
                    onSelect={() =>
                      void navigate({
                        to: '/dashboard/reports/saved/$savedReportId',
                        params: { savedReportId: actions.saved?.id ?? 0 },
                      })
                    }
                  >
                    <AkIcon name="material-symbols:check" />
                    {akMT('reportModule.chat.saved')}
                  </AkMenuItem>
                ) : (
                  <AkMenuItem onSelect={() => setIsSaving(true)}>
                    <AkIcon name="material-symbols:bookmark" />
                    {akMT('reportModule.savedReports.saveReport')}
                  </AkMenuItem>
                ))}

              {chart && active === 'chart' && chart.chart.type !== 'number' && (
                <AkMenuItem
                  onSelect={() =>
                    void downloadChart({
                      container: chartRef.current,
                      reportTitle: title,
                      chartTitle: chart.title || chartTitle(chart.chart, chart.columns),
                      format: 'png',
                    })
                  }
                  data-test-report-card-download-chart
                >
                  <AkIcon name="material-symbols:download" />
                  {akMT('reportModule.view.downloadChartPng')}
                </AkMenuItem>
              )}

              <AkMenuItem disabled={pagination.count === 0} onSelect={() => setIsDownloading(true)}>
                <AkIcon name="material-symbols:download" />
                {akMT('download')}
              </AkMenuItem>
            </AkMenuContent>
          </AkMenu>
        </div>

        {active === 'table' && (
          <div className="relative">
            {data.length === 0 ? (
              <ReportMessage
                kind="empty"
                size="inline"
                title={akMT('noResultsFound')}
                body={akMT('reportModule.noResultDesc')}
                testId="data-test-report-card-empty"
              />
            ) : (
              <>
                <table
                  aria-label={akMT('reportModule.chat.previewLabel', { title })}
                  className="w-full table-fixed border-collapse text-md"
                  data-test-report-card-table
                >
                  <thead>
                    <tr className="bg-background-subtle">
                      {columns.map((column) => (
                        <th
                          key={column.field}
                          scope="col"
                          className="
                            h-8 truncate px-3 text-left text-sm font-semibold text-foreground-muted
                          "
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {data.map((row, index) => (
                      <tr key={index} className="border-t border-divider-subtle">
                        {columns.map((column) => (
                          <td key={column.field} className="h-8.5 truncate px-3">
                            {formatCellValue(row[column.field])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                {hidden > 0 && (
                  <div
                    aria-hidden
                    className="
                      pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-b
                      from-transparent to-background
                    "
                    data-test-report-card-fade
                  />
                )}
              </>
            )}
          </div>
        )}

        {active === 'chart' && (
          <CardCharts charts={charts} selected={slide} onSelect={setSlide} chartRef={chartRef} />
        )}
      </div>

      <div
        className="
          flex flex-wrap items-center gap-2 border-t border-border bg-background-subtle px-4 py-2.5
        "
      >
        <div className="flex flex-1 flex-wrap items-center gap-x-3 text-sm text-foreground-muted">
          {hidden > 0 && (
            <span data-test-report-card-footer>
              {akMT('reportModule.chat.showingRows', { shown: data.length, total })}
            </span>
          )}

          {hasDefaultFilters && <span>{akMT('reportModule.defaultFilter')}</span>}
        </div>

        <AkButton size="sm" asChild>
          <Link
            to="/dashboard/reports/preview/$reportId"
            params={{ reportId }}
            data-test-open-report
          >
            {akMT('reportModule.chat.openReport')}
          </Link>
        </AkButton>
      </div>

      <DownloadDrawer
        open={isDownloading}
        onOpenChange={setIsDownloading}
        defaultType={null}
        disabled={pagination.count === 0}
        getUrl={actions.getDownloadUrl}
      />

      <SaveReportDrawer
        open={isSaving}
        onOpenChange={setIsSaving}
        title={akMT('reportModule.savedReports.saveReport')}
        submitLabel={akMT('reportModule.savedReports.saveReport')}
        defaultName={actions.defaultName}
        save={actions.save}
        onSaved={actions.onSaved}
      />
    </section>
  );
}
