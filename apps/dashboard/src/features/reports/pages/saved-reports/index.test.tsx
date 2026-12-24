import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import { buildSavedReport, buildSavedReportSummary, buildSession } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { lunaRefusal, mockReporting, mockSavedReport, mockSavedReportList } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

const openSavedReports = () => renderAtRoute('/dashboard/reports/saved');

/* Three reports: the newest change, the oldest creation and a pinned one that sorts last by name. */
const REPORTS = [
  buildSavedReportSummary({
    id: 7,
    name: 'Apps per platform',
    query: 'How many apps per platform',
    created_on: '2026-11-03T00:00:00Z',
    updated_on: '2026-11-10T00:00:00Z',
  }),
  buildSavedReportSummary({
    id: 8,
    name: 'Uploads per month',
    query: 'Uploads per month this year',
    has_chart: false,
    created_on: '2026-11-01T00:00:00Z',
    updated_on: '2026-11-20T00:00:00Z',
  }),
  buildSavedReportSummary({
    id: 9,
    name: 'Zero day findings',
    query: 'Open critical findings',
    pinned: true,
    created_on: '2026-11-02T00:00:00Z',
    updated_on: '2026-11-15T00:00:00Z',
  }),
];

/** The report names in the table, top to bottom. */
const listedNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getByRole('link').textContent);

/** Opens a report's ⋯ menu and picks an action. */
const pickAction = async (name: string, action: string) => {
  await userEvent.click(
    screen.getByRole('button', { name: akMT('reportModule.savedReports.moreFor', { name }) })
  );

  await userEvent.click(await screen.findByRole('menuitem', { name: action }));
};

/** The reason shown under the rename field, checked to be the field's own description. */
const renameReason = async (field: HTMLElement, reason: string) => {
  const message = await screen.findByText(reason);

  expect(field.getAttribute('aria-describedby')).toContain(message.id);

  return message;
};

/* Each test renders the whole page through the router, which CI runs a few times slower than a laptop. */
const PAGE_TEST = { timeout: 15_000 };

describe('SavedReportsPage', PAGE_TEST, () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  it('lists every saved report, pinned first and then by last change, each linking to the report', async () => {
    mockSavedReportList(REPORTS);
    await openSavedReports();

    expect(
      await screen.findByRole('heading', { name: akMT('reportModule.savedReports.title') })
    ).toBeInTheDocument();

    expect(await screen.findByText(akMT('reportModule.savedReports.intro'))).toBeInTheDocument();

    expect(listedNames()).toEqual([
      expect.stringContaining('Zero day findings'),
      'Uploads per month',
      'Apps per platform',
    ]);

    const pinned = screen.getByRole('link', { name: /Zero day findings/ });

    expect(pinned).toHaveAttribute('href', '/dashboard/reports/saved/9');
    expect(within(pinned).getByText(akMT('reportModule.savedReports.pinned'))).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportModule.savedReports.count', { count: 3 }))
    ).toBeInTheDocument();
  });

  it('keeps the search and the order in the address as they change', async () => {
    mockSavedReportList(REPORTS);

    const { router } = await openSavedReports();

    await screen.findByRole('link', { name: 'Apps per platform' });

    await userEvent.type(
      screen.getByRole('searchbox', { name: akMT('reportModule.savedReports.searchLabel') }),
      'month'
    );

    await waitFor(() => expect(router.state.location.search).toEqual({ search: 'month' }));

    await userEvent.click(screen.getByRole('button', { name: /Sort/ }));

    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: akMT('reportModule.savedReports.sortName') })
    );

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ search: 'month', sort: 'name' })
    );
  });

  it('opens a link with a search as it was searched', async () => {
    mockSavedReportList(REPORTS);
    await renderAtRoute('/dashboard/reports/saved?search=platform');

    expect(await screen.findByRole('link', { name: 'Apps per platform' })).toBeInTheDocument();
    expect(listedNames()).toEqual(['Apps per platform']);

    expect(
      screen.getByRole('searchbox', { name: akMT('reportModule.savedReports.searchLabel') })
    ).toHaveValue('platform');
  });

  it('leaves the defaults out of the address, and reads a hand-edited order as the default', async () => {
    mockSavedReportList(REPORTS);

    const { router } = await renderAtRoute('/dashboard/reports/saved?sort=sideways');

    await screen.findByRole('link', { name: 'Apps per platform' });

    expect(router.state.location.search).toEqual({});

    expect(listedNames()).toEqual([
      expect.stringContaining('Zero day findings'),
      'Uploads per month',
      'Apps per platform',
    ]);
  });

  it('sorts by creation or by name from the Sort menu, keeping the pinned report on top', async () => {
    mockSavedReportList(REPORTS);
    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });

    await userEvent.click(screen.getByRole('button', { name: /Sort/ }));

    await userEvent.click(
      await screen.findByRole('menuitemradio', {
        name: akMT('reportModule.savedReports.sortCreated'),
      })
    );

    expect(listedNames().slice(1)).toEqual(['Apps per platform', 'Uploads per month']);

    await userEvent.click(screen.getByRole('button', { name: /Sort/ }));

    expect(
      await screen.findByRole('menuitemradio', {
        name: akMT('reportModule.savedReports.sortCreated'),
      })
    ).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(
      screen.getByRole('menuitemradio', { name: akMT('reportModule.savedReports.sortName') })
    );

    expect(listedNames()[0]).toContain('Zero day findings');
    expect(listedNames().slice(1)).toEqual(['Apps per platform', 'Uploads per month']);
  });

  it('searches names and questions as you type, and says how many of the reports are shown', async () => {
    mockSavedReportList(REPORTS);
    await openSavedReports();

    const search = await screen.findByRole('searchbox', {
      name: akMT('reportModule.savedReports.searchLabel'),
    });

    await userEvent.type(search, 'critical');

    expect(listedNames()).toEqual([expect.stringContaining('Zero day findings')]);

    expect(
      screen.getByText(akMT('reportModule.savedReports.showingOf', { shown: 1, count: 3 }))
    ).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(search).toHaveValue('');
    expect(listedNames()).toHaveLength(3);
  });

  it('says when nothing matches, and Clear search brings every report back', async () => {
    mockSavedReportList(REPORTS);
    await openSavedReports();

    await userEvent.type(await screen.findByRole('searchbox'), 'nothing like this');

    expect(screen.getByText(akMT('reportModule.savedReports.noMatchTitle'))).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.savedReports.clearSearch') })
    );

    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(listedNames()).toHaveLength(3);
  });

  it('opens a report from anywhere on its row, but not from its menu', async () => {
    const report = buildSavedReport({ ...REPORTS[1], id: 8 });

    mockSavedReportList(REPORTS);
    mockSavedReport(report);
    await openSavedReports();
    await screen.findByRole('link', { name: 'Uploads per month' });

    await pickAction('Uploads per month', akMT('reportModule.savedReports.renameShort'));
    await userEvent.keyboard('{Escape}');

    expect(
      screen.getByRole('heading', { name: akMT('reportModule.savedReports.title') })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText(/Nov 20, 2026/));

    expect(await screen.findByText(report.description)).toBeInTheDocument();
  });

  it('renames a report in its row, keeping the name on Enter', async () => {
    let body: unknown;

    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildSavedReport({ ...REPORTS[0], name: 'Apps by platform' }));
      })
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.renameShort'));

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    expect(field).toHaveFocus();

    await userEvent.clear(field);
    await userEvent.type(field, 'Apps by platform{Enter}');

    await waitFor(() => expect(body).toEqual({ name: 'Apps by platform' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: akMT('reportModule.savedReports.reportName') })
      ).not.toBeInTheDocument()
    );
  });

  it('keeps the field open with the reason when a name is empty or refused, and Escape keeps the old name', async () => {
    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), () =>
        lunaRefusal('A saved report already has this name.', HTTP_STATUS_CODES.BAD_REQUEST)
      )
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.renameShort'));

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.clear(field);
    await userEvent.keyboard('{Enter}');

    await renameReason(field, akMT('reportModule.savedReports.nameRequired'));

    expect(field).toHaveAttribute('aria-invalid', 'true');

    await userEvent.type(field, 'Uploads per month{Enter}');
    await renameReason(field, 'A saved report already has this name.');

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('link', { name: 'Apps per platform' })).toBeInTheDocument();
  });

  it('pins a report from its menu', async () => {
    let body: unknown;

    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json(buildSavedReport({ ...REPORTS[0], pinned: true }));
      })
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.pin'));

    await waitFor(() => expect(body).toEqual({ pinned: true }));
  });

  it('asks before deleting, and Keep it leaves the report in place', async () => {
    mockSavedReportList(REPORTS);
    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('delete'));

    const drawer = await screen.findByRole('dialog', { name: akMT('confirmation') });

    expect(drawer).toHaveTextContent('Delete the report Apps per platform?');

    await userEvent.click(
      within(drawer).getByRole('button', { name: akMT('reportModule.savedReports.keepIt') })
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(
      screen.getByRole('heading', { name: akMT('reportModule.savedReports.title') })
    ).toBeInTheDocument();
  });

  it('explains how to save a report while there are none, with a way to start one', async () => {
    await openSavedReports();

    expect(
      await screen.findByText(akMT('reportModule.savedReports.emptyTitle'))
    ).toBeInTheDocument();

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();

    for (const link of screen.getAllByRole('link', {
      name: akMT('reportModule.savedReports.newReport'),
    })) {
      expect(link).toHaveAttribute('href', '/dashboard/reports/generate');
    }
  });

  it('says the list could not be loaded', async () => {
    server.use(
      http.get(buildAPITestURL(SavedReportEndpoints.list()), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    await openSavedReports();

    expect(
      await screen.findByText(akMT('reportModule.savedReports.loadFailedTitle'))
    ).toBeInTheDocument();
  });

  it('keeps the list when a report name is opened in a new tab', async () => {
    mockSavedReportList(REPORTS);

    const user = userEvent.setup();
    const { router } = await openSavedReports();

    await user.keyboard('{Control>}');
    await user.click(await screen.findByRole('link', { name: 'Apps per platform' }));
    await user.keyboard('{/Control}');

    expect(router.state.location.pathname).toBe('/dashboard/reports/saved');
  });

  it('closes the rename field without a request when the name is unchanged', async () => {
    const renames: unknown[] = [];

    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), async ({ request }) => {
        renames.push(await request.json());

        return HttpResponse.json(buildSavedReport(REPORTS[0]));
      })
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.renameShort'));
    await userEvent.keyboard('{Enter}');

    expect(
      screen.queryByRole('textbox', { name: akMT('reportModule.savedReports.reportName') })
    ).toBeNull();

    expect(renames).toHaveLength(0);
  });

  it('does not send a refused name again when the field loses focus', async () => {
    const renames: unknown[] = [];

    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), async ({ request }) => {
        renames.push(await request.json());

        return lunaRefusal('A saved report already has this name.');
      })
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.renameShort'));

    const field = screen.getByRole('textbox', {
      name: akMT('reportModule.savedReports.reportName'),
    });

    await userEvent.type(field, '!{Enter}');
    await renameReason(field, 'A saved report already has this name.');

    field.blur();

    expect(renames).toHaveLength(1);
    expect(field).toHaveAttribute('aria-invalid', 'true');
  });

  it('says why a pin did not take', async () => {
    mockSavedReportList(REPORTS);

    server.use(
      http.patch(buildAPITestURL(SavedReportEndpoints.detail(7)), () =>
        lunaRefusal('Pinning is not possible right now.')
      )
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('reportModule.savedReports.pin'));

    expect(await screen.findByText('Pinning is not possible right now.')).toBeInTheDocument();
  });

  it('deletes a report, and Undo restores it', async () => {
    let restored = false;

    mockSavedReportList(REPORTS);

    server.use(
      http.delete(
        buildAPITestURL(SavedReportEndpoints.detail(7)),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT })
      ),
      http.post(buildAPITestURL(SavedReportEndpoints.restore(7)), () => {
        restored = true;

        return HttpResponse.json(buildSavedReport(REPORTS[0]));
      })
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('delete'));

    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: akMT('reportModule.savedReports.deleteReport'),
      })
    );

    expect(await screen.findByText(akMT('reportModule.savedReports.deleted'))).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('undo') }));

    expect(await screen.findByText(akMT('reportModule.savedReports.restored'))).toBeInTheDocument();

    expect(restored).toBe(true);
  });

  it('says why a delete, or an undo, did not take', async () => {
    let deletes = 0;

    mockSavedReportList(REPORTS);

    server.use(
      http.delete(buildAPITestURL(SavedReportEndpoints.detail(7)), () => {
        deletes += 1;

        return deletes === 1
          ? lunaRefusal('This report cannot be deleted now.')
          : new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
      }),
      http.post(buildAPITestURL(SavedReportEndpoints.restore(7)), () =>
        lunaRefusal('This report cannot be restored.')
      )
    );

    await openSavedReports();
    await screen.findByRole('link', { name: 'Apps per platform' });
    await pickAction('Apps per platform', akMT('delete'));

    const confirm = within(await screen.findByRole('dialog')).getByRole('button', {
      name: akMT('reportModule.savedReports.deleteReport'),
    });

    await userEvent.click(confirm);

    expect(await screen.findByText('This report cannot be deleted now.')).toBeInTheDocument();

    await userEvent.click(confirm);
    await userEvent.click(await screen.findByRole('button', { name: akMT('undo') }));

    expect(await screen.findByText('This report cannot be restored.')).toBeInTheDocument();
  });
});
