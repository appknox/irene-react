import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import type { ApiReportPreviewRequest } from '@irene/api/services/report';

import { setReportChatSource } from '@/features/reports/chat/data-source';
import { apiReportChatSource } from '@/features/reports/chat/data-source/api';
import { createMockReportChatSource } from '@/features/reports/chat/data-source/mock';
import { buildSession } from '@tests/factories';
import { renderWithRouterContext } from '@tests/render';
import { mockReporting } from '@tests/reports';

import { CARD_CHART_HEIGHT } from './card-chart';
import { ReportCard } from './report-card';

/** A mock source that hands back a report and remembers how the previews were asked for. */
const startReport = async () => {
  const source = createMockReportChatSource();
  const asked: ApiReportPreviewRequest[] = [];
  const { turn } = await source.start({ text: 'Show findings' });

  setReportChatSource({
    ...source,
    preview: (id, body) => {
      asked.push(body);

      return source.preview(id, body);
    },
  });

  return { reportId: turn.id + 5000, asked };
};

describe('ReportCard', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(() => setReportChatSource(apiReportChatSource));

  it('reads five rows and summarises the rest: title, four columns and a footer saying how many rows there are', async () => {
    const { reportId, asked } = await startReport();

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

    expect(
      screen.queryByText(akMT('reportModule.chat.rowCount', { count: 3000 }))
    ).not.toBeInTheDocument();

    expect(screen.getByText('Showing 5 of 3,000 rows')).toHaveAttribute(
      'data-test-report-card-footer'
    );

    expect(document.querySelector('[data-test-report-card-fade]')).toBeInTheDocument();
    expect(asked).toEqual([{ limit: 5, offset: 0, filter_details: [] }]);
    expect(screen.queryByRole('button', { name: /Selected Columns/ })).not.toBeInTheDocument();
  });

  it('says nothing about the count and draws no fade when every row fits, and leaves the count out of the header', async () => {
    const { reportId } = await startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={5} />);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.tableView') })
    );

    await screen.findByRole('table');

    expect(document.querySelector('[data-test-report-card-footer]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-test-report-card-fade]')).not.toBeInTheDocument();

    expect(
      screen.queryByText(akMT('reportModule.chat.rowCount', { count: 5 }))
    ).not.toBeInTheDocument();
  });

  it('opens on a compact chart when the report draws one, and links to the full report', async () => {
    const { reportId } = await startReport();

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

  afterAll(() => setReportChatSource(apiReportChatSource));

  /** Renders a card and opens its more menu. */
  const openMenu = async () => {
    const { reportId } = await startReport();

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
