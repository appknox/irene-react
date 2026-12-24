import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { ReportCard } from '@/features/reports/components/chat/report-card';
import { buildReport, buildReportPreview, buildSavedReport, buildSession } from '@tests/factories';
import { renderAtRoute, renderWithRouterContext } from '@tests/render';
import { mockReport, mockReporting, mockSavedReport } from '@tests/reports';

const openReport = (id: number) => renderAtRoute(`/dashboard/reports/preview/${id}`);

/** Answers a report whose preview draws a chart, for the chat's report card. */
const startReport = () => {
  const report = buildReport();

  mockReport(report, buildReportPreview());

  return report.id;
};

describe('AI reporting mode: Basic', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting({ mode: 'basic' });
  });

  it('promises a table, not a chart, on the empty chat page', async () => {
    await renderAtRoute('/dashboard/reports/generate');

    expect(
      await screen.findByText(akMT('reportModule.chat.empty.subtitleTable'))
    ).toBeInTheDocument();

    expect(screen.queryByText(akMT('reportModule.chat.empty.subtitle'))).not.toBeInTheDocument();
  });

  it('shows the report as a table, with no Table and Chart switch', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);

    await screen.findByRole('heading', { name: preview.title });
    await screen.findByRole('table');

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.view.chartView') })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.view.tableView') })
    ).not.toBeInTheDocument();
  });

  it('offers no Save report, no save as new and no unsaved chip on the generated report', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    ).not.toBeInTheDocument();

    expect(screen.queryByText(akMT('reportModule.view.notSavedYet'))).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    expect(
      screen.queryByRole('menuitem', { name: akMT('reportModule.view.saveAsNewEllipsis') })
    ).not.toBeInTheDocument();
  });

  it('keeps Saved reports out of the side navigation, and Generate Report in it', async () => {
    await renderAtRoute('/dashboard/reports/generate');

    await screen.findByRole('link', { name: akMT('reportModule.generateReport') });

    expect(
      screen.queryByRole('link', { name: akMT('reportModule.savedReports.title') })
    ).not.toBeInTheDocument();
  });

  it('sends the Saved reports list to Generate Report', async () => {
    const { router } = await renderAtRoute('/dashboard/reports/saved');

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/reports/generate'));

    expect(document.querySelector('[data-test-saved-reports-page]')).not.toBeInTheDocument();
  });

  it('sends a saved report to Generate Report', async () => {
    const saved = buildSavedReport();

    mockSavedReport(saved);

    const { router } = await renderAtRoute(`/dashboard/reports/saved/${saved.id}`);

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/reports/generate'));
  });

  it('draws no chart in the chat report card, whatever the report holds, and offers no Save report', async () => {
    const reportId = startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={10} />);

    const table = await screen.findByRole('table');

    expect(within(table).getAllByRole('columnheader').length).toBeGreaterThan(0);
    expect(document.querySelector('[data-test-report-card-chart]')).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.view.chartView') })
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    expect(
      screen.queryByRole('menuitem', { name: akMT('reportModule.savedReports.saveReport') })
    ).not.toBeInTheDocument();

    expect(screen.getByRole('menuitem', { name: akMT('download') })).toBeInTheDocument();
  });
});

describe('AI reporting mode: Advanced', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting({ mode: 'advanced' });
  });

  it('offers the Table and Chart switch and Save report on the generated report', async () => {
    const request = buildReport();
    const preview = buildReportPreview();

    mockReport(request, preview);
    await openReport(request.id);
    await screen.findByRole('heading', { name: preview.title });

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    ).toBeInTheDocument();
  });

  it('leads to Saved reports from the side navigation, and opens its list', async () => {
    const { router } = await renderAtRoute('/dashboard/reports/saved');

    expect(
      await screen.findByRole('link', { name: akMT('reportModule.savedReports.title') })
    ).toHaveAttribute('href', '/dashboard/reports/saved');

    await waitFor(() =>
      expect(document.querySelector('[data-test-saved-reports-page]')).toBeInTheDocument()
    );

    expect(router.state.location.pathname).toBe('/dashboard/reports/saved');
  });

  it('opens on the chart in the chat report card', async () => {
    const reportId = startReport();

    renderWithRouterContext(<ReportCard reportId={reportId} query="Show findings" rowCount={10} />);

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.view.chartView'),
        pressed: true,
      })
    ).toBeInTheDocument();

    expect(document.querySelector('[data-test-report-card-chart]')).toBeInTheDocument();
  });
});
