import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import type { ApiReportPreview } from '@irene/api/services/report';

import {
  buildConversation,
  buildConversationDetail,
  buildReport,
  buildReportColumns,
  buildReportPreview,
  buildReportRow,
  buildSavedReport,
  buildSession,
  buildTurn,
} from '@tests/factories';

import { chartFileName } from '@/features/reports/utils/chart/chart-export';
import { chartTitle } from '@/features/reports/utils/chart/chart-title';
import { renderAtRoute, renderWithRouterContext } from '@tests/render';
import { mockReport, mockReporting, mockSavedReport } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

import { CARD_CHART_HEIGHT } from './card-chart-height';
import { ReportCard } from './report-card';

/**
 * Answers a report whose columns are all default ones, more than the card shows,
 * with five rows and a bar chart, and remembers how its previews were asked for.
 */
const startReport = () => {
  const report = buildReport();
  const columns = buildReportColumns().map((column) => ({ ...column, is_default: true }));
  const rows = Array.from({ length: 5 }, (_, index) => buildReportRow({ id: index }));

  const asked = mockReport(
    report,
    buildReportPreview(
      {
        columns: [...columns, { ...columns[0], field: 'platform' }],
        pagination: { count: 10, limit: 5, offset: 0 },
      },
      rows
    )
  );

  return { reportId: report.id, asked };
};

describe('ReportCard', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => vi.restoreAllMocks());

  it('reads five rows and summarises the rest: title, four columns and a footer saying how many rows there are', async () => {
    const { reportId, asked } = startReport();

    renderWithRouterContext(
      <ReportCard reportId={reportId} query="Show findings" rowCount={3000} />
    );

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.tableView') })
    );

    const table = await screen.findByRole('table');

    expect(within(table).getAllByRole('columnheader')).toHaveLength(4);
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    expect(screen.getByText('Showing 5 of 3,000 rows')).toBeInTheDocument();

    expect(screen.queryByText('3,000 rows')).not.toBeInTheDocument();

    expect(screen.getByText('Showing 5 of 3,000 rows')).toHaveAttribute(
      'data-test-report-card-footer'
    );

    expect(document.querySelector('[data-test-report-card-fade]')).toBeInTheDocument();
    expect(asked).toEqual([{ limit: 5, offset: 0, filter_details: [] }]);
    expect(screen.queryByRole('button', { name: /Selected Columns/ })).not.toBeInTheDocument();
  });

  it('says nothing about the count and draws no fade when every row fits, and leaves the count out of the header', async () => {
    const { reportId } = startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={5} />);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.tableView') })
    );

    await screen.findByRole('table');

    expect(document.querySelector('[data-test-report-card-footer]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-report-card-fade]')).not.toBeInTheDocument();

    expect(screen.queryByText('5 rows')).not.toBeInTheDocument();
  });

  it('opens on a compact chart when the report draws one, and links to the full report', async () => {
    const { reportId } = startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={10} />);

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.view.chartView'),
        pressed: true,
      })
    ).toBeInTheDocument();

    const holder = document.querySelector('[data-test-report-card-chart]');

    expect(
      within(holder as HTMLElement).queryByRole('group', {
        name: akMT('reportModule.view.chartType'),
      })
    ).not.toBeInTheDocument();

    expect(
      within(holder as HTMLElement).queryByRole('button', {
        name: new RegExp(akMT('reportModule.view.customize')),
      })
    ).not.toBeInTheDocument();

    expect(holder).not.toHaveClass('overflow-y-auto');
    expect(holder?.className).not.toMatch(/max-h|overflow/);

    await waitFor(() =>
      expect(Number(holder?.querySelector('svg')?.getAttribute('height'))).toBeLessThanOrEqual(
        CARD_CHART_HEIGHT
      )
    );

    expect(
      screen.getByRole('link', { name: akMT('reportModule.chat.openReport') })
    ).toHaveAttribute('href', `/dashboard/reports/preview/${reportId}`);

    expect(
      screen.getByRole('link', { name: akMT('reportModule.chat.openReport') })
    ).toHaveTextContent(akMT('reportModule.chat.openReport'));

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    ).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: akMT('downloadReport') })).not.toBeInTheDocument();
  });
});

describe('ReportCard more menu', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  /** Renders a card and opens its more menu. */
  const openMenu = async () => {
    const { reportId } = startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={5} />);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );
  };

  it('lists Save report and Download, each with its label', async () => {
    await openMenu();

    expect(
      await screen.findByRole('menuitem', { name: akMT('reportModule.savedReports.saveReport') })
    ).toBeInTheDocument();

    expect(screen.getByRole('menuitem', { name: akMT('download') })).toBeInTheDocument();
  });

  it('opens the save drawer from Save report', async () => {
    await openMenu();

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.savedReports.saveReport') })
    );

    expect(await screen.findByRole('dialog')).toHaveTextContent(
      akMT('reportModule.savedReports.saveReport')
    );
  });

  it('opens the download drawer from Download', async () => {
    await openMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('download') }));

    expect(await screen.findByRole('dialog')).toHaveTextContent(akMT('downloadReport'));
  });
});

/** The drawing calls a chart's PNG makes, which jsdom's canvas does not have. */
type DrawingContext = Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect' | 'drawImage'>;

describe('ReportCard on a report from Luna', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Answers a report with this preview and draws its card. */
  const renderCard = (preview: ApiReportPreview, rowCount: number | null = null) => {
    const report = buildReport();

    mockReport(report, preview);

    renderWithRouterContext(
      <ReportCard reportId={report.id} query={preview.title} rowCount={rowCount} />
    );

    return report;
  };

  const openMenu = async () =>
    userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

  it('says a report with no rows found nothing, and holds Download back', async () => {
    renderCard(buildReportPreview({ charts: [] }, []));

    expect(await screen.findByText(akMT('noResultsFound'))).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await openMenu();

    expect(await screen.findByRole('menuitem', { name: akMT('download') })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('notes the default filter of a report that has one, and counts the rows from the preview', async () => {
    const rows = Array.from({ length: 5 }, (_, index) => buildReportRow({ id: index }));
    const pagination = { count: 40, limit: 5, offset: 0 };

    renderCard(buildReportPreview({ charts: [], pagination }, rows));

    expect(await screen.findByText(akMT('reportModule.defaultFilter'))).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportModule.chat.showingRows', { shown: 5, total: pagination.count }))
    ).toBeInTheDocument();
  });

  it.each([
    ['its own title', false],
    ['a title made from its columns when it has none', true],
  ])('saves the chart in view as a PNG named after the report and %s', async (_case, untitled) => {
    const preview = buildReportPreview();
    const [chart] = preview.charts;
    const shown = untitled ? { ...chart, title: '' } : chart;
    const saved: string[] = [];

    vi.stubGlobal(
      'Image',
      class {
        onload: () => void = () => undefined;
        set src(_: string) {
          queueMicrotask(() => this.onload());
        }
      }
    );

    const canvas = document.createElement('canvas');
    const create = document.createElement.bind(document);
    const context: DrawingContext = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };

    vi.spyOn(canvas, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);

    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? canvas : create(tag)
    );

    vi.spyOn(canvas, 'toBlob').mockImplementation((callback) =>
      callback(new Blob(['png'], { type: 'image/png' }))
    );

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:chart');

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      saved.push(this.download);
    });

    renderCard({ ...preview, charts: [shown] });

    await waitFor(() =>
      expect(document.querySelector('[data-test-report-card-chart] svg')).toBeInTheDocument()
    );

    await openMenu();

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.view.downloadChartPng') })
    );

    const title = shown.title || chartTitle(shown.chart, shown.columns);

    await waitFor(() => expect(saved).toEqual([chartFileName(preview.title, title, 'png')]));
  });

  it('says Saved once the report is saved, and opens the saved report from there', async () => {
    const report = buildReport();
    const preview = buildReportPreview();
    const saved = buildSavedReport({ name: preview.title, report: report.id });
    const conversation = buildConversation();

    const turn = buildTurn({
      kind: 'report',
      report: {
        id: report.id,
        title: preview.title,
        report_type: 'xlsx',
        row_count: preview.pagination.count,
        created_on: report.created_on,
      },
    });

    mockReport(report, preview);
    mockSavedReport(saved);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.list()), () =>
        HttpResponse.json(saved, { status: HTTP_STATUS_CODES.CREATED })
      )
    );

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'idle', version: conversation.version },
        })
      )
    );

    const { router } = await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await openMenu();

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.savedReports.saveReport') })
    );

    const drawer = await screen.findByRole('dialog');

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await openMenu();

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.chat.saved') })
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/dashboard/reports/saved/${saved.id}`)
    );
  }, 15000);
});
