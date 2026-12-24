import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import type { ApiSavedReport } from '@irene/api/services/saved-report';

import { buildSavedReport, buildSession } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { lunaRefusal, mockReporting, mockSavedReport } from '@tests/reports';
import { chooseOption } from '@tests/select';
import { buildAPITestURL, server } from '@tests/server';

const openReport = (report: ApiSavedReport) =>
  renderAtRoute(`/dashboard/reports/saved/${report.id}`);

/** Hides the report's first column, which leaves the report with unsaved changes. */
const hideFirstColumn = async (report: ApiSavedReport) => {
  await userEvent.click(await screen.findByRole('button', { name: /Selected Columns · 2/ }));

  await userEvent.click(
    within(await screen.findByRole('dialog')).getByRole('checkbox', {
      name: report.columns[0]?.label,
    })
  );

  await userEvent.keyboard('{Escape}');
};

const unsavedChip = () =>
  akMT('reportModule.view.unsavedChanges', {
    summary: akMT('reportModule.view.columnsHidden', { count: 1 }),
  });

/** The reason shown under the rename field, checked to be the field's own description. */
const renameReason = async (field: HTMLElement, reason: string) => {
  const message = await screen.findByText(reason);

  expect(field.getAttribute('aria-describedby')).toContain(message.id);

  return message;
};

/* Each test renders the whole page through the router, which CI runs a few times slower than a laptop. */
const PAGE_TEST = { timeout: 15_000 };

describe('SavedReportPage', PAGE_TEST, () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  it('shows the saved report as saved', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);

    expect(await screen.findByRole('heading', { name: report.name })).toBeInTheDocument();
    expect(screen.getByText(report.description)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: akMT('reportModule.view.saved') })).toBeDisabled();
  });

  it('keeps the description it was saved with, not the question', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);

    expect(await screen.findByText(report.description)).toBeInTheDocument();
    expect(screen.queryByText(report.query)).not.toBeInTheDocument();
  });

  it('shows the question when the report has no description', async () => {
    const report = buildSavedReport({ description: '' });

    mockSavedReport(report);
    await openReport(report);

    expect(await screen.findByText(report.query)).toBeInTheDocument();
  });

  it('places the report under Saved reports in the breadcrumb, by its name', async () => {
    const report = buildSavedReport({ name: 'Apps per platform' });

    mockSavedReport(report);
    await openReport(report);

    const name = await screen.findByText('Apps per platform', {
      selector: '[aria-current="page"]',
    });

    const crumbs = name.closest('nav') as HTMLElement;

    expect(
      within(crumbs).getByRole('link', { name: akMT('reportModule.savedReports.title') })
    ).toHaveAttribute('href', '/dashboard/reports/saved');
  });

  it('renames the report in place over its title, without a dialog, keeping the name on Enter', async () => {
    let body: unknown;
    const report = buildSavedReport({ name: 'Apps per platform' });

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...report, name: 'Apps by platform' });
      })
    );

    await openReport(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    expect(field).toHaveFocus();
    expect(field).toHaveValue('Apps per platform');

    await userEvent.clear(field);
    await userEvent.type(field, 'Apps by platform{Enter}');

    await waitFor(() => expect(body).toEqual({ name: 'Apps by platform' }));
    expect(await screen.findByRole('heading', { name: 'Apps by platform' })).toBeInTheDocument();

    expect(
      screen.queryByRole('textbox', { name: akMT('reportModule.savedReports.reportName') })
    ).not.toBeInTheDocument();
  });

  it('keeps the rename field open with Luna’s reason, and Escape keeps the old title', async () => {
    const report = buildSavedReport({ name: 'Apps per platform' });

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () =>
        lunaRefusal('A saved report already has this name.', HTTP_STATUS_CODES.BAD_REQUEST)
      )
    );

    await openReport(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.savedReports.rename') })
    );

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.clear(field);
    await userEvent.type(field, 'Uploads per month{Enter}');

    await renameReason(field, 'A saved report already has this name.');

    expect(field).toHaveAttribute('aria-invalid', 'true');

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('heading', { name: 'Apps per platform' })).toBeInTheDocument();
  });

  it('opens with the saved columns and filters', async () => {
    const filters = [
      { id: 'report', filter_details: { app: { operator: 'icontains', value: 'shop' } } },
    ];

    const report = buildSavedReport({ view_config: { columns: ['findings'], filters } });
    const previews = mockSavedReport(report);

    await openReport(report);

    expect(await screen.findByRole('button', { name: /Selected Columns · 1/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Advanced Filters · 1/ })).toBeInTheDocument();

    await waitFor(() =>
      expect(previews[0]).toEqual({ limit: 10, offset: 0, filter_details: filters })
    );
  });

  it('says what changed, and saves it over the report', async () => {
    const report = buildSavedReport();
    let body: unknown;

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({
          ...report,
          view_config: { columns: ['findings'], filters: [] },
        });
      })
    );

    await openReport(report);
    await hideFirstColumn(report);

    expect(await screen.findByText(unsavedChip())).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.saveChanges') })
    );

    const drawer = await screen.findByRole('dialog');

    expect(
      within(drawer).getByText(akMT('reportModule.view.columnsHidden', { count: 1 }))
    ).toBeInTheDocument();

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.view.updateReport') })
    );

    await waitFor(() =>
      expect(body).toEqual({
        view_config: { version: 1, columns: ['findings'], filters: [], charts: {} },
      })
    );

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.view.saved') })
    ).toBeDisabled();
  });

  it('counts a chart change as unsaved, and saves it with the report', async () => {
    const base = buildSavedReport();

    const report = {
      ...base,
      charts: base.charts.map((chart) => ({
        ...chart,
        chart: { type: 'stacked_bar' as const, x: 'app', y: ['findings'], series: 'severity' },
      })),
    };

    let body: unknown;

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(report);
      })
    );

    await openReport(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.chartView') })
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.chartGrouped') })
    );

    expect(
      await screen.findByText(
        akMT('reportModule.view.unsavedChanges', {
          summary: akMT('reportModule.view.chartChanged'),
        })
      )
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.saveChanges') })
    );

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.view.updateReport'),
      })
    );

    await waitFor(() =>
      expect(body).toMatchObject({
        view_config: { charts: { c1: expect.objectContaining({ type: 'grouped' }) } },
      })
    );
  });

  it('saves the changes as a new report and opens it', async () => {
    const report = buildSavedReport();
    const copy = buildSavedReport({ name: `${report.name} (2)` });
    let body: unknown;

    mockSavedReport(report);
    mockSavedReport(copy);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.copy(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(copy, { status: HTTP_STATUS_CODES.CREATED });
      })
    );

    await openReport(report);
    await hideFirstColumn(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.saveChanges') })
    );

    const drawer = await screen.findByRole('dialog');

    await userEvent.click(
      within(drawer).getByRole('radio', { name: new RegExp(akMT('reportModule.view.saveAsNew')) })
    );

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.view.saveAsNew') })
    );

    expect(await screen.findByRole('heading', { name: copy.name })).toBeInTheDocument();
    expect(body).toMatchObject({ name: copy.name, view_config: { columns: ['findings'] } });
  });

  it('discards the changes from the menu', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);
    await hideFirstColumn(report);
    await screen.findByText(unsavedChip());

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.view.discardChanges') })
    );

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.view.saved') })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('columnheader', { name: report.columns[0]?.label })
    ).toBeInTheDocument();
  });

  it('asks before leaving with unsaved changes', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);
    await hideFirstColumn(report);
    await screen.findByText(unsavedChip());

    await userEvent.click(
      screen.getByRole('link', { name: akMT('reportModule.aiGenerateEngine') })
    );

    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText(akMT('reportModule.view.unsavedTitle'))).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole('button', { name: akMT('reportModule.view.keepEditing') })
    );

    expect(screen.getByRole('heading', { name: report.name })).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('link', { name: akMT('reportModule.aiGenerateEngine') })
    );

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.view.leaveWithoutSaving'),
      })
    );

    expect(await screen.findByText(akMT('reportModule.chat.empty.title'))).toBeInTheDocument();
  });

  it('keeps the page size in the address, and changing it with unsaved changes stays on the report', async () => {
    const report = buildSavedReport();
    const previews = mockSavedReport(report);
    const { router } = await openReport(report);

    await hideFirstColumn(report);
    await screen.findByText(unsavedChip());

    await chooseOption(screen.getByRole('combobox', { name: akMT('recordPerPage') }), '25');

    await waitFor(() => expect(router.state.location.search).toEqual({ limit: 25 }));
    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 25, offset: 0 }));

    expect(screen.queryByText(akMT('reportModule.view.unsavedTitle'))).not.toBeInTheDocument();
    expect(screen.getByText(unsavedChip())).toBeInTheDocument();
  });

  it('opens on the page its address holds', async () => {
    const report = buildSavedReport();
    const previews = mockSavedReport(report);

    await renderAtRoute(`/dashboard/reports/saved/${report.id}?limit=50&offset=50`);

    await waitFor(() => expect(previews.at(-1)).toMatchObject({ limit: 50, offset: 50 }));
  });

  it('says when the report was last updated', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);

    expect(await screen.findByText(/Last updated/)).toBeInTheDocument();
  });

  it('offers no refresh, since a saved report runs live', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);

    await screen.findByRole('heading', { name: report.name });

    expect(screen.queryByRole('button', { name: /^refresh$/i })).not.toBeInTheDocument();
  });

  it('pins the report from the menu', async () => {
    const report = buildSavedReport({ pinned: false });
    let body: unknown;

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ ...report, pinned: true });
      })
    );

    await openReport(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.savedReports.pin') })
    );

    await waitFor(() => expect(body).toEqual({ pinned: true }));
  });

  it('deletes the report and goes back to Generate', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);

    server.use(
      http.delete(
        buildAPITestURL(SavedReportEndpoints.detail(report.id)),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT })
      )
    );

    await openReport(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

    await userEvent.click(
      await screen.findByRole('menuitem', { name: akMT('reportModule.savedReports.deleteReport') })
    );

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.savedReports.deleteReport'),
      })
    );

    expect(await screen.findByText(akMT('reportModule.chat.empty.title'))).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: akMT('undo') })).toBeInTheDocument();
  });

  it('says a report that is gone is not available, with the way to Generate', async () => {
    const report = buildSavedReport();

    server.use(
      http.get(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () =>
        lunaRefusal('This report isn’t available.', HTTP_STATUS_CODES.NOT_FOUND)
      )
    );

    await openReport(report);

    expect(
      await screen.findByText(akMT('reportModule.savedReports.notAvailableTitle'))
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: akMT('reportModule.view.generateAReport') })
    ).toHaveAttribute('href', '/dashboard/reports/generate');
  });

  it('marks Saved reports in the navigation while a report is open', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);

    await screen.findByText(report.description);

    expect(document.querySelector('[data-test-side-nav-item="saved-reports"]')).toHaveAttribute(
      'aria-current',
      'page'
    );
  });
});

describe('SavedReportPage actions', PAGE_TEST, () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const openMenu = async () =>
    userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.moreActions') })
    );

  const pickMenuItem = async (name: string) => {
    await openMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name }));
  };

  it('says the report could not be read when Luna fails for another reason', async () => {
    const report = buildSavedReport();

    server.use(
      http.get(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () =>
        lunaRefusal(faker.lorem.sentence(), HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR)
      )
    );

    await openReport(report);

    expect(await screen.findByText(akMT('reportModule.failedToPreview'))).toBeInTheDocument();
    expect(screen.getByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('says why the rows could not load', async () => {
    const report = buildSavedReport();
    const reason = faker.lorem.sentence();

    mockSavedReport(report);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.preview(report.id)), () => lunaRefusal(reason))
    );

    await openReport(report);

    expect(await screen.findByText(reason)).toBeInTheDocument();
  });

  it('says why a pin did not take', async () => {
    const report = buildSavedReport({ pinned: true });
    const reason = faker.lorem.sentence();

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () => lunaRefusal(reason))
    );

    await openReport(report);
    await pickMenuItem(akMT('reportModule.savedReports.unpin'));

    expect(await screen.findByText(reason)).toBeInTheDocument();
  });

  it('copies the report link from the menu, and says so when the clipboard refuses', async () => {
    const report = buildSavedReport();

    /* Installs the clipboard jsdom does not have. */
    userEvent.setup();
    mockSavedReport(report);
    await openReport(report);

    await pickMenuItem(akMT('reportModule.view.copyLink'));

    expect(await screen.findByText(akMT('reportModule.view.linkCopied'))).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(window.location.href);

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await pickMenuItem(akMT('reportModule.view.copyLink'));

    expect(await screen.findByText(akMT('reportModule.view.linkCopyFailed'))).toBeInTheDocument();
  });

  it('downloads the columns shown, without leaving the page', async () => {
    const report = buildSavedReport();
    const url = faker.internet.url();
    const clicked: string[] = [];
    let body: unknown;

    mockSavedReport(report);

    server.use(
      http.post(
        buildAPITestURL(SavedReportEndpoints.downloadUrl(report.id)),
        async ({ request }) => {
          body = await request.json();

          return HttpResponse.json({ url });
        }
      )
    );

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked.push(this.href);
    });

    await openReport(report);
    await hideFirstColumn(report);

    await userEvent.click(await screen.findByRole('button', { name: akMT('downloadReport') }));
    await userEvent.click(await screen.findByRole('button', { name: akMT('download') }));

    await waitFor(() => expect(clicked).toEqual([new URL(url).href]));

    expect(body).toMatchObject({
      columns: report.columns.slice(1).map((column) => column.field),
      filter_details: [],
    });
  });

  it('saves a copy from the menu under a free name, after a Cancel that leaves the report as it is', async () => {
    const report = buildSavedReport();
    const copy = buildSavedReport({ name: `${report.name} (2)` });
    let body: unknown;

    mockSavedReport(report);
    mockSavedReport(copy);

    server.use(
      http.post(buildAPITestURL(SavedReportEndpoints.copy(report.id)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(copy, { status: HTTP_STATUS_CODES.CREATED });
      })
    );

    await openReport(report);
    await pickMenuItem(akMT('reportModule.view.saveAsNewEllipsis'));

    expect(
      within(await screen.findByRole('dialog')).getByRole('textbox', { name: akMT('name') })
    ).toHaveValue(copy.name);

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await pickMenuItem(akMT('reportModule.view.saveAsNewEllipsis'));

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.view.saveAsNew'),
      })
    );

    expect(await screen.findByRole('heading', { name: copy.name })).toBeInTheDocument();
    expect(body).toMatchObject({ name: copy.name });
  });

  it('opens Save changes from the question asked on leaving, where a new name is needed and Cancel stays', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);
    await hideFirstColumn(report);
    await screen.findByText(unsavedChip());

    await userEvent.click(
      screen.getByRole('link', { name: akMT('reportModule.aiGenerateEngine') })
    );

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.view.saveChanges'),
      })
    );

    const drawer = await screen.findByRole('dialog', {
      name: akMT('reportModule.view.saveChanges'),
    });

    await userEvent.click(
      within(drawer).getByRole('radio', { name: new RegExp(akMT('reportModule.view.saveAsNew')) })
    );

    const name = within(drawer).getByRole('textbox', {
      name: akMT('reportModule.view.newReportName'),
    });

    await userEvent.clear(name);

    expect(
      within(drawer).getByRole('button', { name: akMT('reportModule.view.saveAsNew') })
    ).toBeDisabled();

    await userEvent.type(name, faker.lorem.words(2));

    expect(
      within(drawer).getByRole('button', { name: akMT('reportModule.view.saveAsNew') })
    ).toBeEnabled();

    await userEvent.click(within(drawer).getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('heading', { name: report.name })).toBeInTheDocument();
    expect(screen.getByText(unsavedChip())).toBeInTheDocument();
  });

  it('stays on the report when the question asked on leaving is closed with Escape', async () => {
    const report = buildSavedReport();

    mockSavedReport(report);
    await openReport(report);
    await hideFirstColumn(report);
    await screen.findByText(unsavedChip());

    await userEvent.click(
      screen.getByRole('link', { name: akMT('reportModule.aiGenerateEngine') })
    );

    await screen.findByText(akMT('reportModule.view.unsavedTitle'));
    await userEvent.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByText(akMT('reportModule.view.unsavedTitle'))).toBeNull()
    );

    expect(screen.getByRole('heading', { name: report.name })).toBeInTheDocument();
  });

  it('keeps Save changes open with Luna’s reason when the update is refused', async () => {
    const report = buildSavedReport();
    const reason = faker.lorem.sentence();

    mockSavedReport(report);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () => lunaRefusal(reason))
    );

    await openReport(report);
    await hideFirstColumn(report);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.view.saveChanges') })
    );

    const drawer = await screen.findByRole('dialog');

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.view.updateReport') })
    );

    expect(await within(drawer).findByRole('alert')).toHaveTextContent(reason);
  });
});
