import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportRequestEndpoints } from '@irene/api/services/report-request/endpoints';
import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import {
  buildReportPreview,
  buildReportRequest,
  buildSavedReport,
  buildSavedReportSummary,
  buildSession,
} from '@tests/factories';

import { lunaRefusal, mockReporting, mockReportRequest, mockSavedReport, mockSavedReportList } from '@tests/reports';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const openRequest = (id: number) => renderAtRoute(`/dashboard/reports/preview/${id}`);

/** Stands in for the browser's location, so a test can read where the page sent it. */
const stubLocation = () => {
  const location = { ...window.location };

  vi.spyOn(window, 'location', 'get').mockReturnValue(location);

  return location;
};

describe('ReportRequestPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  it('renames the title in place, and offers that name on Save', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') }));

    const field = screen.getByRole('textbox', { name: akMT('reportModule.savedReports.reportName') });

    await userEvent.clear(field);
    await userEvent.type(field, 'Tracker apps{Enter}');

    expect(await screen.findByRole('heading', { name: 'Tracker apps' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.savedReports.saveReport') }));

    expect(within(await screen.findByRole('dialog')).getByRole('textbox', { name: akMT('name') })).toHaveValue(
      'Tracker apps'
    );
  });

  it('keeps the title when the rename is cancelled with Escape', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') }));
    await userEvent.type(screen.getByRole('textbox', { name: akMT('reportModule.savedReports.reportName') }), ' x{Escape}');

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
  });

  it('offers save as new, refresh and discard in the menu, and discard puts the title back', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') }));
    await userEvent.type(screen.getByRole('textbox', { name: akMT('reportModule.savedReports.reportName') }), '!{Enter}');
    await screen.findByRole('heading', { name: `${preview.title}!` });

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.view.moreActions') }));

    const menu = await screen.findByRole('menu');

    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      akMT('reportModule.view.saveAsNewEllipsis'),
      akMT('reportModule.savedReports.refreshData'),
      akMT('reportModule.view.discardChanges'),
    ]);

    await userEvent.click(within(menu).getByRole('menuitem', { name: akMT('reportModule.view.discardChanges') }));

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
  });

  it('marks Generate Report in the navigation while a generated report is open', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(screen.getByRole('link', { name: akMT('reportModule.generateReport') })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('says when the rows were read, and reads them again on Refresh', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const bodies = mockReportRequest(request, preview);

    await openRequest(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(await screen.findByText(/Last updated/)).toBeInTheDocument();

    const before = bodies.length;

    await userEvent.click(screen.getByRole('button', { name: akMT('refresh') }));

    await waitFor(() => expect(bodies.length).toBeGreaterThan(before));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the report: title, question, default columns, rows and chart', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
    expect(screen.getByText(request.query)).toBeInTheDocument();
    expect(screen.getByText(String(preview.data[0]?.app))).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: preview.columns[3]?.label })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.view.chartView') }));

    const labelOf = (field: string) => preview.columns.find((column) => column.field === field)?.label;

    /* The chart sits in a card of its own, named for what it draws. */
    expect(
      screen.getByRole('region', {
        name: akMT('reportModule.view.chartTitleBy', { measure: labelOf('findings'), category: labelOf('app') }),
      })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('reportModule.view.notSavedYet'))).toBeInTheDocument();
  });

  it('asks to rephrase a question that could not be answered, without fetching rows', async () => {
    const request = buildReportRequest({ is_relevant: false, error: false });
    const previews = mockReportRequest(request);

    await openRequest(request.id);

    expect(await screen.findByText(akMT('reportModule.rephrasingErrorHeader'))).toBeInTheDocument();
    expect(previews).toHaveLength(0);
  });

  it('says when generating failed, with Luna’s reason', async () => {
    const request = buildReportRequest({ is_relevant: false, error: true, error_message: 'Try naming the app.' });

    mockReportRequest(request);
    await openRequest(request.id);

    expect(await screen.findByText(akMT('reportModule.somethingWentWrongHeader'))).toBeInTheDocument();
    expect(screen.getByText('Try naming the app.')).toBeInTheDocument();
  });

  it('says a request that is not the account’s is not available', async () => {
    server.use(
      http.get(buildAPITestURL(ReportRequestEndpoints.detail(5)), () =>
        lunaRefusal('Report request not found', HTTP_STATUS_CODES.NOT_FOUND)
      )
    );

    await openRequest(5);

    expect(await screen.findByText(akMT('reportModule.savedReports.notAvailableTitle'))).toBeInTheDocument();
  });

  it('says when no rows match', async () => {
    const request = buildReportRequest();

    mockReportRequest(request, buildReportPreview({}, []));
    await openRequest(request.id);

    expect(await screen.findByText(akMT('reportModule.savedReports.noRowsTitle'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: akMT('downloadReport') })).toBeDisabled();
  });

  it('hides a column at once, and keeps at least one on', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const [first] = preview.columns;

    mockReportRequest(request, preview);
    await openRequest(request.id);

    await userEvent.click(await screen.findByRole('button', { name: /Selected Columns · 3/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.click(within(popover).getByRole('checkbox', { name: first?.label }));

    expect(screen.queryByRole('columnheader', { name: first?.label })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Selected Columns · 2/ })).toBeInTheDocument();
  });

  it('moves a column from its grip with the keyboard, and Reset puts the columns back', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const [first, second] = preview.columns;

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Selected Columns · 3/ }));

    const popover = await screen.findByRole('dialog');
    const reset = within(popover).getByRole('button', { name: akMT('reportModule.view.reset') });

    expect(reset).toBeDisabled();

    within(popover)
      .getByRole('button', { name: akMT('reportModule.view.reorderColumn', { column: second?.label ?? '' }) })
      .focus();

    await userEvent.keyboard('{ArrowUp}');

    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent(second?.label ?? '');
    expect(reset).toBeEnabled();

    await userEvent.click(reset);

    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent(first?.label ?? '');
  });

  it('sorts the rows by a column header: ascending, descending, then as they came', async () => {
    const request = buildReportRequest();

    const preview = buildReportPreview({}, [
      { app: 'b.app', severity: 'Low', findings: 2, id: 1 },
      { app: 'a.app', severity: 'High', findings: 9, id: 2 },
    ]);

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await screen.findByText('b.app');

    const header = screen.getByTitle(akMT('reportModule.view.sortBy', { column: preview.columns[0]?.label ?? '' }));
    const firstCell = () => screen.getAllByRole('row')[1]?.firstElementChild;

    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent('a.app');

    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent('b.app');
    expect(header.closest('th')).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(header);
    expect(header.closest('th')).toHaveAttribute('aria-sort', 'none');
  });

  it('asks for a number before comparing a number column, and holds Apply until then', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const numeric = preview.columns.find((column) => column.type === 'integer');

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Advanced Filters · 0/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.selectOptions(
      within(popover).getByRole('combobox', { name: akMT('reportModule.view.conditionColumn', { position: 1 }) }),
      numeric?.field ?? ''
    );

    await userEvent.selectOptions(
      within(popover).getByRole('combobox', { name: akMT('reportModule.view.conditionOperator', { position: 1 }) }),
      'gt'
    );

    await userEvent.type(
      within(popover).getByRole('textbox', { name: akMT('reportModule.view.conditionValue', { position: 1 }) }),
      'many'
    );

    expect(within(popover).getByRole('alert')).toHaveTextContent(akMT('reportModule.view.enterNumber'));
    expect(within(popover).getByRole('button', { name: akMT('reportModule.view.applyFilters') })).toBeDisabled();
  });

  it('offers the Table and Chart switch only for a report with a chart', async () => {
    const request = buildReportRequest();

    mockReportRequest(request, buildReportPreview({ chart: null, chart_data: [] }));
    await openRequest(request.id);
    await screen.findByRole('button', { name: /Selected Columns/ });

    expect(screen.queryByRole('group', { name: akMT('reportModule.view.viewMode') })).not.toBeInTheDocument();
  });

  it('draws the chart as stacked or grouped bars, with Line off for categories that have no order', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.view.chartView') }));

    const types = screen.getByRole('group', { name: akMT('reportModule.view.chartType') });
    const stacked = within(types).getByRole('button', { name: akMT('reportModule.view.chartStacked') });
    const grouped = within(types).getByRole('button', { name: akMT('reportModule.view.chartGrouped') });

    expect(stacked).toHaveAttribute('aria-pressed', 'true');
    expect(within(types).getByRole('button', { name: akMT('reportModule.view.chartLine') })).toBeDisabled();
    expect(screen.getByRole('img', { name: new RegExp(`^${String(preview.data[0]?.app)}`) })).toBeInTheDocument();

    await userEvent.click(grouped);

    expect(grouped).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('img', { name: akMT('reportModule.view.customised') })).toBeInTheDocument();
  });

  it('customizes the chart in the panel, and Reset puts it back', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const measure = new RegExp(`^${preview.columns[2]?.label ?? ''}`);

    mockReportRequest(request, preview);
    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.view.chartView') }));
    await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));

    const panel = screen.getByRole('complementary', { name: akMT('reportModule.view.customizeChartPanel') });

    /* Every section is in one column, as the design stacks them, rather than behind tabs. */
    for (const section of ['sectionData', 'tabSeries', 'tabDisplay', 'tabAxes', 'tabNumbers'] as const) {
      expect(within(panel).getByRole('region', { name: akMT(`reportModule.view.${section}`) })).toBeInTheDocument();
    }

    expect(within(panel).getByRole('button', { name: akMT('reportModule.view.closeCustomize') })).toHaveFocus();

    await userEvent.click(within(panel).getByRole('switch', { name: akMT('reportModule.view.legend') }));

    expect(await screen.findByRole('button', { name: measure, pressed: true })).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole('button', { name: akMT('reportModule.view.resetToDefault') }));

    expect(screen.queryByRole('button', { name: measure, pressed: true })).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: akMT('reportModule.view.resetToDefault') })).toBeDisabled();

    await userEvent.click(within(panel).getByRole('button', { name: akMT('reportModule.view.done') }));

    expect(screen.getByRole('button', { name: /^Customize/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('closes Customize with Escape, keeping the changes', async () => {
    const request = buildReportRequest();

    mockReportRequest(request);
    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.view.chartView') }));
    await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));

    const panel = screen.getByRole('complementary', { name: akMT('reportModule.view.customizeChartPanel') });

    await userEvent.selectOptions(within(panel).getByRole('combobox', { name: akMT('reportModule.view.numberFormat') }), '1.2K');
    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: /^Customize/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('img', { name: akMT('reportModule.view.customised') })).toBeInTheDocument();
  });

  it('pages through the rows from the footer, with Previous off on the first page', async () => {
    const request = buildReportRequest();
    const previews = mockReportRequest(request, buildReportPreview({ pagination: { count: 25, limit: 10, offset: 0 } }));

    await openRequest(request.id);

    const previous = await screen.findByRole('button', { name: akMT('reportModule.savedReports.previousPage') });

    expect(previous).toBeDisabled();
    expect(screen.getByText(akMT('reportModule.savedReports.pageRange', { from: 1, to: 2, count: 25 }))).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.savedReports.nextPage') }));

    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 10, offset: 10 }));
  });

  it('filters the rows through Luna', async () => {
    const request = buildReportRequest();
    const previews = mockReportRequest(request);

    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Advanced Filters · 0/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.type(within(popover).getByRole('textbox'), 'shop');
    await userEvent.click(within(popover).getByRole('button', { name: akMT('reportModule.view.applyFilters') }));

    await waitFor(() =>
      expect(previews.at(-1)).toEqual({
        limit: 10,
        offset: 0,
        filter_details: [{ id: 'report', filter_details: { app: { operator: 'eq', value: 'shop' } } }],
      })
    );

    expect(await screen.findByRole('button', { name: /Advanced Filters · 1/ })).toBeInTheDocument();
  });

  it('downloads the shown columns with the filters, in the chosen format', async () => {
    const request = buildReportRequest({ report_type: 'csv' });
    let body: unknown;

    mockReportRequest(request);

    server.use(
      http.post(buildAPITestURL(ReportRequestEndpoints.downloadUrl(request.id)), async ({ request: sent }) => {
        body = await sent.json();

        return HttpResponse.json({ url: 'https://api.example.com/download?cache_key=k' });
      })
    );

    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('downloadReport') }));

    const location = stubLocation();

    await userEvent.click(await screen.findByRole('button', { name: akMT('download') }));

    await waitFor(() => expect(location.href).toBe('https://api.example.com/download?cache_key=k'));
    expect(body).toMatchObject({ report_type: 'csv', filter_details: [] });
  });

  it('saves the report with the view on screen and opens it', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();
    const saved = buildSavedReport({ name: preview.title, report_request: request.id });
    let body: unknown;

    mockReportRequest(request, preview);
    mockSavedReport(saved);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.list()), async ({ request: sent }) => {
        body = await sent.json();

        return HttpResponse.json(saved, { status: HTTP_STATUS_CODES.CREATED });
      })
    );

    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') }));

    const drawer = await screen.findByRole('dialog');

    expect(within(drawer).getByRole('textbox', { name: akMT('name') })).toHaveValue(preview.title);

    await userEvent.click(within(drawer).getByRole('button', { name: akMT('reportModule.savedReports.saveReport') }));

    expect(await screen.findByRole('heading', { name: saved.name })).toBeInTheDocument();

    expect(body).toEqual({
      report_request: request.id,
      name: preview.title,
      view_config: { version: 1, columns: ['app', 'severity', 'findings'], filters: [], chart: null },
    });
  });

  it('numbers the suggested name when a saved report has it', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReportRequest(request, preview);
    mockSavedReportList([buildSavedReportSummary({ name: preview.title })]);

    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') }));

    expect(within(await screen.findByRole('dialog')).getByRole('textbox')).toHaveValue(`${preview.title} (2)`);
  });

  it('shows Luna’s refusal under the name', async () => {
    const request = buildReportRequest();
    const message = 'You have 50 saved reports, the most you can keep.';

    mockReportRequest(request);
    server.use(http.post(buildAPITestURL(SavedReportEndpoints.list()), () => lunaRefusal(message)));

    await openRequest(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') }));

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('offers no saving where the organization has no saved reports', async () => {
    const request = buildReportRequest();
    const preview = buildReportPreview();

    mockReporting({ savedReports: false });
    mockReportRequest(request, preview);
    await openRequest(request.id);

    await screen.findByRole('heading', { name: preview.title });

    expect(screen.queryByRole('button', { name: akMT('reportModule.savedReports.saveReport') })).not.toBeInTheDocument();
    expect(screen.queryByText(akMT('reportModule.view.notSavedYet'))).not.toBeInTheDocument();
  });
});
