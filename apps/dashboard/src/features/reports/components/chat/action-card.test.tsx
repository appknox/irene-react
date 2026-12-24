import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportEndpoints } from '@irene/api/services/report/endpoints';
import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { ApiTurnAction } from '@irene/api/services/conversation';

import {
  buildReport,
  buildReportPreview,
  buildSavedReport,
  buildSavedReportSummary,
  buildSession,
  buildTurn,
} from '@tests/factories';

import { renderWithRouterContext } from '@tests/render';
import { mockReport, mockReporting, mockSavedReportList } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

import { ActionCard } from './action-card';

/** Draws an action on a report Luna made, as a turn just watched finishing does when `live`. */
const renderAction = (action: ApiTurnAction, live = true) => {
  const report = buildReport();
  const preview = buildReportPreview();

  mockReport(report, preview);

  renderWithRouterContext(
    <ActionCard
      turnId={buildTurn().id}
      action={action}
      live={live}
      report={{ id: report.id, query: preview.title }}
    />
  );

  return { report, preview };
};

describe('ActionCard', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => vi.restoreAllMocks());

  it('marks adding the report to a dashboard as coming soon', () => {
    renderAction({ name: 'add_to_dashboard' });

    const card = screen.getByRole('region', {
      name: akMT('reportModule.chat.action.dashboardTitle'),
    });

    expect(card).toHaveTextContent(akMT('reportModule.chat.action.dashboardBody'));
    expect(card).toHaveTextContent(akMT('reportModule.chat.action.comingSoon'));
  });

  it('reads a schedule with no interval as every 0 days', () => {
    renderAction({ name: 'schedule_email' });

    expect(
      screen.getByText(akMT('reportModule.chat.action.scheduleBody', { count: 0 }))
    ).toBeInTheDocument();
  });

  it('opens the download on the format asked for, and downloads the shown columns in it', async () => {
    const clicked: string[] = [];
    let body: unknown;
    const { report, preview } = renderAction({ name: 'download', report_type: 'csv' });

    server.use(
      http.post(buildAPITestURL(ReportEndpoints.downloadUrl(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ url: 'https://api.example.com/download?cache_key=k' });
      })
    );

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push(this.href);
    });

    const drawer = await screen.findByRole('dialog');
    const download = within(drawer).getByRole('button', { name: akMT('download') });

    await waitFor(() => expect(download).toBeEnabled());
    await userEvent.click(download);

    await waitFor(() => expect(clicked).toEqual(['https://api.example.com/download?cache_key=k']));

    expect(body).toMatchObject({
      report_type: 'csv',
      columns: preview.columns
        .filter((column) => column.is_default)
        .map(({ field, label }) => ({ field, label })),
    });
  });

  it('offers the download with the drawer shut when the conversation is reopened', async () => {
    renderAction({ name: 'download' }, false);

    const open = await screen.findByRole('button', { name: akMT('downloadReport') });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(open).toBeEnabled());
  });

  it('opens the save form for a turn watched finishing, and saves the report under its name', async () => {
    const { report, preview } = renderAction({ name: 'save' });
    const saved = buildSavedReport({ name: preview.title, report: report.id });
    const notified = vi.spyOn(akNotify, 'success');
    let body: unknown;

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.list()), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(saved, { status: HTTP_STATUS_CODES.CREATED });
      })
    );

    const drawer = await screen.findByRole('dialog');

    await waitFor(() =>
      expect(within(drawer).getByRole('textbox', { name: akMT('name') })).toHaveValue(preview.title)
    );

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.savedReports.saveReport') })
    );

    await waitFor(() =>
      expect(notified).toHaveBeenCalledWith(akMT('reportModule.view.reportSaved'), {
        description: akMT('reportModule.view.reportSavedBody', { name: saved.name }),
      })
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(body).toMatchObject({ report: report.id, name: preview.title });
  });

  it('keeps the save form shut on a reopened conversation, and numbers a name already saved', async () => {
    const report = buildReport();
    const preview = buildReportPreview();

    mockSavedReportList([buildSavedReportSummary({ name: preview.title })]);
    mockReport(report, preview);

    renderWithRouterContext(
      <ActionCard
        turnId={buildTurn().id}
        action={{ name: 'save' }}
        live={false}
        report={{ id: report.id, query: preview.title }}
      />
    );

    const save = await screen.findByRole('button', {
      name: akMT('reportModule.savedReports.saveReport'),
    });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await waitFor(() => expect(save).toBeEnabled());
    await userEvent.click(save);

    await waitFor(() =>
      expect(
        within(screen.getByRole('dialog')).getByRole('textbox', { name: akMT('name') })
      ).toHaveValue(`${preview.title} (2)`)
    );
  });

  it('leaves a save out where the mode cannot save', async () => {
    mockReporting({ mode: 'basic' });
    renderAction({ name: 'save' });

    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: akMT('reportModule.chat.action.saveTitle') })
      ).not.toBeInTheDocument()
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
