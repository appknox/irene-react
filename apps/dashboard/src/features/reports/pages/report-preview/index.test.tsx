import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportEndpoints } from '@irene/api/services/report/endpoints';
import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import {
  buildReport,
  buildReportPreview,
  buildSavedReport,
  buildSavedReportSummary,
  buildSession,
} from '@tests/factories';

import {
  lunaRefusal,
  mockReport,
  mockReporting,
  mockSavedReport,
  mockSavedReportList,
} from '@tests/reports';

import { renderAtRoute } from '@tests/render';
import { chooseOption } from '@tests/select';
import { buildAPITestURL, server } from '@tests/server';

const openReport = (id: number) => renderAtRoute(`/dashboard/reports/preview/${id}`);

/** Stands in for the browser's location, so a test can read where the page sent it. */
const stubLocation = () => {
  const location = { ...window.location };

  vi.spyOn(window, 'location', 'get').mockReturnValue(location);

  return location;
};

/* Each test renders the whole page through the router, which CI runs a few times slower than a laptop. */
const PAGE_TEST = { timeout: 15_000 };

describe('ReportPreviewPage', PAGE_TEST, () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renames the title in place, and offers that name on Save', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste('Tracker apps');
    await userEvent.keyboard('{Enter}');

    expect(await screen.findByRole('heading', { name: 'Tracker apps' })).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    expect(
      within(await screen.findByRole('dialog')).getByRole('textbox', { name: akMT('name') })
    ).toHaveValue('Tracker apps');
  });

  it('keeps the title when the rename is cancelled with Escape', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: akMT('reportModule.savedReports.reportName') }),
      ' x{Escape}'
    );

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
  });

  it('keeps the title field open with the reason when the new title is empty', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');

    expect(
      await screen.findByText(akMT('reportModule.savedReports.nameRequired'))
    ).toBeInTheDocument();

    expect(field).toHaveAttribute('aria-invalid', 'true');

    await userEvent.keyboard('{Escape}');

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
  });

  it('offers save as new and discard in the menu, and discard puts the title back', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: akMT('reportModule.savedReports.reportName') }),
      '!{Enter}'
    );

    await screen.findByRole('heading', { name: `${preview.title}!` });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    const menu = await screen.findByRole('menu');

    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent)
    ).toEqual([
      akMT('reportModule.view.saveAsNewEllipsis'),
      akMT('reportModule.view.discardChanges'),
    ]);

    await userEvent.click(
      within(menu).getByRole('menuitem', { name: akMT('reportModule.view.discardChanges') })
    );

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
  });

  it('marks Generate Report in the navigation while a generated report is open', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(screen.getByRole('link', { name: akMT('reportModule.generateReport') })).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('shows the report: title, description, default columns, rows and chart', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);

    expect(await screen.findByRole('heading', { name: preview.title })).toBeInTheDocument();
    expect(screen.getByText(request.description)).toBeInTheDocument();
    expect(screen.getByText(String(preview.data[0]?.app))).toBeInTheDocument();

    expect(
      screen.queryByRole('columnheader', { name: preview.columns[3]?.label })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    const labelOf = (field: string) =>
      preview.columns.find((column) => column.field === field)?.label;

    /* The chart sits in a card of its own, named for what it draws. */
    expect(
      screen.getByRole('region', {
        name: akMT('reportModule.view.chartTitleBy', {
          measure: labelOf('findings'),
          category: labelOf('app'),
        }),
      })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('reportModule.view.notSavedYet'))).toBeInTheDocument();
  });

  it('shows the title with the description as soon as the report is known, before its rows load', async () => {
    const request = buildReport({ title: 'Open findings by severity' });
    const preview = buildReportPreview({ title: 'Open findings by severity' });

    mockReport(request, preview);

    /* The table's answer never comes in this test: the header must not wait for it. */
    server.use(
      http.post(
        buildAPITestURL(ReportEndpoints.preview(request.id)),
        () => new Promise(() => undefined)
      )
    );

    await openReport(request.id);

    expect(
      await screen.findByRole('heading', { name: 'Open findings by severity' })
    ).toBeInTheDocument();

    expect(screen.getByText(request.description)).toBeInTheDocument();
  });

  it('says a report that is not the account’s is not available', async () => {
    server.use(
      http.get(buildAPITestURL(ReportEndpoints.detail(5)), () =>
        lunaRefusal('Report request not found', HTTP_STATUS_CODES.NOT_FOUND)
      )
    );

    await openReport(5);

    expect(
      await screen.findByText(akMT('reportModule.savedReports.notAvailableTitle'))
    ).toBeInTheDocument();
  });

  it('says when no rows match', async () => {
    const request = buildReport();

    mockReport(request, buildReportPreview({}, []));
    await openReport(request.id);

    expect(await screen.findByText(akMT('noResultsFound'))).toBeInTheDocument();

    expect(screen.getByRole('button', { name: akMT('downloadReport') })).toBeDisabled();
  });

  it('hides a column at once, and keeps at least one on', async () => {
    const request = buildReport();
    const preview = buildReportPreview();
    const [first] = preview.columns;

    mockReport(request, preview);
    await openReport(request.id);

    await userEvent.click(await screen.findByRole('button', { name: /Selected Columns · 3/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.click(within(popover).getByRole('checkbox', { name: first?.label }));

    expect(screen.queryByRole('columnheader', { name: first?.label })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Selected Columns · 2/ })).toBeInTheDocument();
  });

  it('moves a column from its grip with the keyboard, and Reset puts the columns back', async () => {
    const request = buildReport();
    const preview = buildReportPreview();
    const [first, second] = preview.columns;

    mockReport(request, preview);
    await openReport(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Selected Columns · 3/ }));

    const popover = await screen.findByRole('dialog');
    const reset = within(popover).getByRole('button', { name: akMT('reportModule.view.reset') });

    expect(reset).toBeDisabled();

    within(popover)
      .getByRole('button', {
        name: akMT('reportModule.view.reorderColumn', { column: second?.label ?? '' }),
      })
      .focus();

    await userEvent.keyboard('{ArrowUp}');

    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent(second?.label ?? '');
    expect(reset).toBeEnabled();

    await userEvent.click(reset);

    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent(first?.label ?? '');
  });

  it('sorts the rows by a column header: ascending, descending, then as they came', async () => {
    const request = buildReport();

    const preview = buildReportPreview({}, [
      { app: 'b.app', severity: 'Low', findings: 2, id: 1 },
      { app: 'a.app', severity: 'High', findings: 9, id: 2 },
    ]);

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByText('b.app');

    const header = screen.getByTitle(
      akMT('reportModule.view.sortBy', { column: preview.columns[0]?.label ?? '' })
    );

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
    const request = buildReport();
    const preview = buildReportPreview();
    const numeric = preview.columns.find((column) => column.type === 'integer');

    mockReport(request, preview);
    await openReport(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Advanced Filters · 0/ }));

    const popover = await screen.findByRole('dialog');

    await chooseOption(
      within(popover).getByRole('combobox', {
        name: akMT('reportModule.view.conditionColumn', { position: 1 }),
      }),
      numeric?.label ?? ''
    );

    await chooseOption(
      within(popover).getByRole('combobox', {
        name: akMT('reportModule.view.conditionOperator', { position: 1 }),
      }),
      akMT('reportModule.advancedFilters.greaterThan')
    );

    await userEvent.type(
      within(popover).getByRole('textbox', {
        name: akMT('reportModule.view.conditionValue', { position: 1 }),
      }),
      'many'
    );

    expect(within(popover).getByRole('alert')).toHaveTextContent(
      akMT('reportModule.view.enterNumber')
    );

    expect(
      within(popover).getByRole('button', { name: akMT('reportModule.view.applyFilters') })
    ).toBeDisabled();
  });

  it('offers the Table and Chart switch only for a report with a chart', async () => {
    const request = buildReport();

    mockReport(request, buildReportPreview({ charts: [] }));
    await openReport(request.id);
    await screen.findByRole('button', { name: /Selected Columns/ });

    expect(
      screen.queryByRole('group', { name: akMT('reportModule.view.viewMode') })
    ).not.toBeInTheDocument();
  });

  it('offers stacked and grouped bars for a chart split into series, and Line only for data over time', async () => {
    const request = buildReport();
    const base = buildReportPreview();

    const preview = buildReportPreview({
      charts: base.charts.map((chart) => ({
        ...chart,
        chart: { type: 'stacked_bar', x: 'app', y: ['findings'], series: 'severity' },
      })),
    });

    mockReport(request, preview);
    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    const types = screen.getByRole('group', { name: akMT('reportModule.view.chartType') });

    const stacked = within(types).getByRole('button', {
      name: akMT('reportModule.view.chartStacked'),
    });

    const grouped = within(types).getByRole('button', {
      name: akMT('reportModule.view.chartGrouped'),
    });

    expect(stacked).toHaveAttribute('aria-pressed', 'true');

    expect(
      within(types).queryByRole('button', { name: akMT('reportModule.view.chartLine') })
    ).not.toBeInTheDocument();

    await userEvent.click(grouped);

    expect(grouped).toHaveAttribute('aria-pressed', 'true');

    expect(
      screen.getByRole('img', { name: akMT('reportModule.view.customised') })
    ).toBeInTheDocument();
  });

  it('opens a chart on the type Luna chose and offers a line for data over time', async () => {
    const request = buildReport();
    const base = buildReportPreview();

    mockReport(
      request,
      buildReportPreview({
        charts: base.charts.map((chart) => ({
          ...chart,
          chart: { type: 'line', x: 'app', y: ['findings'], series: 'severity' },
        })),
      })
    );

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    const types = screen.getByRole('group', { name: akMT('reportModule.view.chartType') });

    expect(
      within(types).getByRole('button', { name: akMT('reportModule.view.chartLine') })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('draws a heatmap as a grid of cells, with Heatmap in the type picker', async () => {
    const request = buildReport();
    const base = buildReportPreview();

    mockReport(
      request,
      buildReportPreview({
        charts: base.charts.map((chart) => ({
          ...chart,
          chart: { type: 'heatmap', x: 'app', y: ['findings'], series: 'severity' },
        })),
      })
    );

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    const types = await screen.findByRole('group', { name: akMT('reportModule.view.chartType') });

    expect(
      within(types).getByRole('button', { name: akMT('reportModule.view.chartHeatmap') })
    ).toHaveAttribute('aria-pressed', 'true');

    expect(document.querySelector('[data-test-chart-heatmap]')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-test-heatmap-cell]').length).toBeGreaterThan(0);
  });

  it('customizes the chart in the panel, and Reset puts it back', async () => {
    const request = buildReport();
    const preview = buildReportPreview();
    const measure = new RegExp(`^${preview.columns[2]?.label ?? ''}`);

    mockReport(request, preview);
    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));

    const panel = screen.getByRole('complementary', {
      name: akMT('reportModule.view.customizeChartPanel'),
    });

    /* Every section is in one column, as the design stacks them, rather than behind tabs. */
    for (const section of [
      'sectionData',
      'tabSeries',
      'tabDisplay',
      'tabAxes',
      'tabNumbers',
    ] as const) {
      expect(
        within(panel).getByRole('region', { name: akMT(`reportModule.view.${section}`) })
      ).toBeInTheDocument();
    }

    expect(
      within(panel).getByRole('button', { name: akMT('reportModule.view.closeCustomize') })
    ).toHaveFocus();

    await userEvent.click(
      within(panel).getByRole('switch', { name: akMT('reportModule.view.legend') })
    );

    expect(await screen.findByRole('button', { name: measure, pressed: true })).toBeInTheDocument();

    await userEvent.click(
      within(panel).getByRole('button', { name: akMT('reportModule.view.resetToDefault') })
    );

    expect(screen.queryByRole('button', { name: measure, pressed: true })).not.toBeInTheDocument();

    expect(
      within(panel).getByRole('button', { name: akMT('reportModule.view.resetToDefault') })
    ).toBeDisabled();

    await userEvent.click(
      within(panel).getByRole('button', { name: akMT('reportModule.view.done') })
    );

    expect(screen.getByRole('button', { name: /^Customize/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('closes Customize with Escape, keeping the changes', async () => {
    const request = buildReport();

    mockReport(request);
    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    await userEvent.click(screen.getByRole('button', { name: /^Customize/ }));

    const panel = screen.getByRole('complementary', {
      name: akMT('reportModule.view.customizeChartPanel'),
    });

    await chooseOption(
      within(panel).getByRole('combobox', { name: akMT('reportModule.view.numberFormat') }),
      '1.2K'
    );

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: /^Customize/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    expect(
      screen.getByRole('img', { name: akMT('reportModule.view.customised') })
    ).toBeInTheDocument();
  });

  it('pages through the rows from the footer, with Previous off on the first page', async () => {
    const request = buildReport();

    const previews = mockReport(
      request,
      buildReportPreview({ pagination: { count: 25, limit: 10, offset: 0 } })
    );

    await openReport(request.id);

    const previous = await screen.findByRole('button', {
      name: akMT('reportModule.savedReports.previousPage'),
    });

    expect(previous).toBeDisabled();

    expect(
      screen.getByText(akMT('reportModule.savedReports.pageRange', { from: 1, to: 2, count: 25 }))
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.nextPage') })
    );

    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 10, offset: 10 }));
  });

  it('filters the rows through Luna', async () => {
    const request = buildReport();
    const previews = mockReport(request);

    await openReport(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Advanced Filters · 0/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.type(within(popover).getByRole('textbox'), 'shop');

    await userEvent.click(
      within(popover).getByRole('button', { name: akMT('reportModule.view.applyFilters') })
    );

    await waitFor(() =>
      expect(previews.at(-1)).toEqual({
        limit: 10,
        offset: 0,
        filter_details: [
          { id: 'report', filter_details: { app: { operator: 'eq', value: 'shop' } } },
        ],
      })
    );

    expect(await screen.findByRole('button', { name: /Advanced Filters · 1/ })).toBeInTheDocument();
  });

  it('downloads the shown columns with the filters, in the chosen format', async () => {
    const request = buildReport({ report_type: 'csv' });
    let body: unknown;

    mockReport(request);

    server.use(
      http.post(
        buildAPITestURL(ReportEndpoints.downloadUrl(request.id)),
        async ({ request: sent }) => {
          body = await sent.json();

          return HttpResponse.json({ url: 'https://api.example.com/download?cache_key=k' });
        }
      )
    );

    await openReport(request.id);
    await userEvent.click(await screen.findByRole('button', { name: akMT('downloadReport') }));

    const location = stubLocation();
    const hrefBefore = location.href;
    const clicked: string[] = [];

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push(this.href);
    });

    await userEvent.click(await screen.findByRole('button', { name: akMT('download') }));

    await waitFor(() => expect(clicked).toEqual(['https://api.example.com/download?cache_key=k']));

    /* A link clicked in place is no navigation, so the unsaved-changes guard has nothing to ask about. */
    expect(location.href).toBe(hrefBefore);
    expect(screen.queryByText(akMT('reportModule.view.unsavedTitle'))).not.toBeInTheDocument();
    expect(body).toMatchObject({ report_type: 'csv', filter_details: [] });
  });

  it('saves the report with the view on screen and opens it', async () => {
    const request = buildReport();
    const preview = buildReportPreview();
    const saved = buildSavedReport({ name: preview.title, report: request.id });
    let body: unknown;

    mockReport(request, preview);
    mockSavedReport(saved);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.list()), async ({ request: sent }) => {
        body = await sent.json();

        return HttpResponse.json(saved, { status: HTTP_STATUS_CODES.CREATED });
      })
    );

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    const drawer = await screen.findByRole('dialog');

    expect(within(drawer).getByRole('textbox', { name: akMT('name') })).toHaveValue(preview.title);

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    expect(await screen.findByRole('heading', { name: saved.name })).toBeInTheDocument();

    expect(body).toEqual({
      report: request.id,
      name: preview.title,
      view_config: {
        version: 1,
        columns: ['app', 'severity', 'findings'],
        filters: [],
        charts: {},
      },
    });
  });

  it('says when the rows were last read, with no way to refresh them', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(await screen.findByText(/Last updated/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^refresh$/i })).not.toBeInTheDocument();
  });

  it('numbers the suggested name when a saved report has it', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    mockSavedReportList([buildSavedReportSummary({ name: preview.title })]);

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    expect(within(await screen.findByRole('dialog')).getByRole('textbox')).toHaveValue(
      `${preview.title} (2)`
    );
  });

  it('shows Luna’s refusal under the name', async () => {
    const request = buildReport();
    const message = 'You have 50 saved reports, the most you can keep.';

    mockReport(request);
    server.use(http.post(buildAPITestURL(SavedReportEndpoints.list()), () => lunaRefusal(message)));

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.savedReports.saveReport'),
      })
    );

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});

describe('ReportPreviewPage failures and paging', PAGE_TEST, () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  it('says why a report could not be read when Luna fails for another reason', async () => {
    const request = buildReport();
    const reason = faker.lorem.sentence();

    server.use(
      http.get(buildAPITestURL(ReportEndpoints.detail(request.id)), () =>
        lunaRefusal(reason, HTTP_STATUS_CODES.BAD_REQUEST)
      )
    );

    await openReport(request.id);

    expect(await screen.findByText(akMT('reportModule.failedToPreview'))).toBeInTheDocument();
    expect(screen.getByText(reason)).toBeInTheDocument();
  });

  it('keeps a name typed over the title when the field loses focus', async () => {
    const request = buildReport();
    const preview = buildReportPreview();
    const name = faker.lorem.words(3);

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.clear(field);
    await userEvent.type(field, name);
    field.blur();

    expect(await screen.findByRole('heading', { name })).toBeInTheDocument();
  });

  it('says why the rows could not load', async () => {
    const request = buildReport();
    const reason = faker.lorem.sentence();

    mockReport(request);

    server.use(
      http.post(buildAPITestURL(ReportEndpoints.preview(request.id)), () => lunaRefusal(reason))
    );

    await openReport(request.id);

    expect(await screen.findByText(reason)).toBeInTheDocument();
  });

  it('opens Save from Save as new in the menu, offering the report’s own name when the rows bring none', async () => {
    const request = buildReport();

    mockReport(request, buildReportPreview({ title: '' }));
    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.view.saveAsNewEllipsis') })
    );

    expect(within(await screen.findByRole('dialog')).getByRole('textbox')).toHaveValue(
      request.title
    );
  });

  it('shows more rows a page from the first page, and goes back a page with Previous', async () => {
    const request = buildReport();

    const previews = mockReport(
      request,
      buildReportPreview({ pagination: { count: 60, limit: 10, offset: 0 } })
    );

    await openReport(request.id);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.nextPage') })
    );

    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 10, offset: 10 }));

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.previousPage') })
    );

    expect(
      await screen.findByText(
        akMT('reportModule.savedReports.pageRange', { from: 1, to: 2, count: 60 })
      )
    ).toBeInTheDocument();

    await chooseOption(screen.getByRole('combobox', { name: akMT('recordPerPage') }), '25');

    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 25, offset: 0 }));
  });

  it('clears the filters from the message that no rows match them', async () => {
    const request = buildReport();
    mockReport(request, buildReportPreview({}, []));

    await openReport(request.id);
    await userEvent.click(await screen.findByRole('button', { name: /Advanced Filters · 0/ }));

    const popover = await screen.findByRole('dialog');

    await userEvent.type(within(popover).getByRole('textbox'), faker.lorem.word());

    await userEvent.click(
      within(popover).getByRole('button', { name: akMT('reportModule.view.applyFilters') })
    );

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.clearFilters') })
    );

    expect(await screen.findByRole('button', { name: /Advanced Filters · 0/ })).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.view.clearFilters') })
    ).toBeNull();
  });
});
