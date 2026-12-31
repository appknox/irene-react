import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspReport,
  buildRaspReportApp,
  buildRaspReportPeriod,
} from '@tests/factories/rasp-reports';

import { buildRaspListedAppRow, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspReports, RASP_REPORTS_URLS } from '@tests/rasp/reports';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const REPORTS = '/dashboard/rasp/reports';
const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const WALLET = 'com.example.wallet';

const { saveAs } = vi.hoisted(() => ({ saveAs: vi.fn() }));

vi.mock('@/features/rasp/utils/save-as', () => ({ saveAs }));

const text = (name: string) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const button = (name: string) => screen.getByRole('button', { name: text(name) });
const form = () => within(screen.getByRole('dialog'));
const nameField = () => form().getByLabelText('Name');
const recipientsField = () => form().getByLabelText('Recipients');
const rowOf = (name: string) => screen.getByRole('row', { name: new RegExp(name) });

const chips = () =>
  Array.from(document.querySelectorAll('[data-test-rasp-recipient]'), (chip) => chip.textContent);

const openList = async () => {
  const rendered = await renderAtRoute(REPORTS);

  await screen.findByRole('table', { name: 'Reports' });

  return rendered;
};

const openReport = async (id: string) => {
  const rendered = await renderAtRoute(`${REPORTS}/${id}`);

  await screen.findByRole('table', { name: 'By app' });
  await screen.findByRole('button', { name: 'Download CSV' });

  return rendered;
};

/** Opens a report's menu and presses one of its items. */
const pressInMenu = async (name: string, item: string) => {
  await userEvent.click(button(`Actions for ${name}`));
  await userEvent.click(await screen.findByRole('menuitem', { name: item }));
};

/** Chooses an option of a select in the form. */
const choose = async (label: string, option: string) => {
  await userEvent.click(form().getByRole('combobox', { name: label }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

beforeEach(() => {
  saveAs.mockClear();
  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe({ scopes: ['events:read', 'policy:write'] });
  mockRaspAppsSection({ apps: [buildRaspListedAppRow({ appId: WALLET, name: 'Wallet' })] });
});

describe('RaspReportsPage', () => {
  it('lists each report with its apps, schedule and recipients', async () => {
    const weekly = buildRaspReport({ recipients: ['ana@example.com', 'ben@example.com'] });

    const monthly = buildRaspReport({
      cadence: 'monthly',
      monthDay: 'last',
      hour: 17,
      paused: true,
      appIds: [WALLET],
    });

    mockRaspReports({ reports: [weekly, monthly] });

    await openList();

    expect(rowOf(weekly.name)).toHaveTextContent('All apps');
    expect(rowOf(weekly.name)).toHaveTextContent('Weekly, Monday, 08:00');
    expect(rowOf(weekly.name)).toHaveTextContent('ana@example.com+1');
    expect(rowOf(weekly.name)).not.toHaveTextContent('Paused');

    expect(
      within(rowOf(weekly.name)).getByRole('button', { name: 'ana@example.com, ben@example.com' })
    ).toBeInTheDocument();

    expect(rowOf(monthly.name)).toHaveTextContent(WALLET);
    expect(rowOf(monthly.name)).toHaveTextContent('Monthly, Last day, 17:00Paused');

    expect(screen.getByRole('link', { name: weekly.name })).toHaveAttribute(
      'href',
      `${REPORTS}/${weekly.id}`
    );
  });

  it('says that reports are not emailed yet', async () => {
    mockRaspReports();
    await openList();
    expect(screen.getByText(akMT('rasp.reports.notEmailed'))).toBeInTheDocument();
  });

  it('offers one button and no table when there are no reports', async () => {
    mockRaspReports({ reports: [] });

    await renderAtRoute(REPORTS);

    expect(await screen.findByText('No reports yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Schedule report' })).toHaveLength(1);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows its real headings while the reports are read', async () => {
    mockRaspReports();
    server.use(http.get(RASP_REPORTS_URLS.reports, () => delay('infinite')));

    await renderAtRoute(REPORTS);

    expect(await screen.findByText('Loading reports')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Schedule' })).toBeInTheDocument();
  });

  it('offers to read again when the reports were refused', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });

    server.use(http.get(RASP_REPORTS_URLS.reports, () => raspRefusal(403, 'scope_missing')));

    await renderAtRoute(REPORTS);

    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();

    mockRaspReports({ reports: [report] });
    await userEvent.click(button(akMT('retry')));
    expect(await screen.findByRole('link', { name: report.name })).toBeInTheDocument();
  });

  it('offers no change to a member who may not write policy', async () => {
    mockRaspMe({ scopes: ['events:read'] });

    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });

    const rendered = await openList();

    expect(screen.queryByRole('button', { name: 'Schedule report' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();

    rendered.unmount();
    await openReport(report.id);

    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
  });

  it('pauses and resumes a report, and its menu follows', async () => {
    const report = buildRaspReport();
    const { writes } = mockRaspReports({ reports: [report] });

    await openList();
    await pressInMenu(report.name, 'Pause');

    expect(await screen.findByText('Report paused')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(report.name)).toHaveTextContent('Paused'));

    await pressInMenu(report.name, 'Resume');

    expect(await screen.findByText('Report resumed')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(report.name)).not.toHaveTextContent('Paused'));

    expect(writes.map(({ path }) => path)).toEqual([
      `reports/${report.id}/pause`,
      `reports/${report.id}/resume`,
    ]);
  });

  it('says why a pause was refused, and changes nothing', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });
    server.use(http.post(RASP_REPORTS_URLS.pause, () => raspRefusal(503, 'unavailable')));

    await openList();
    await pressInMenu(report.name, 'Pause');

    expect(await screen.findByText('unavailable')).toBeInTheDocument();
    expect(rowOf(report.name)).not.toHaveTextContent('Paused');
  });

  it('asks before it deletes, and brings the report back', async () => {
    const report = buildRaspReport();
    const { writes } = mockRaspReports({ reports: [report, buildRaspReport()] });

    await openList();
    await pressInMenu(report.name, 'Delete report');

    expect(screen.getByRole('dialog')).toHaveTextContent(`Delete “${report.name}”?`);
    await userEvent.click(button('Keep it'));
    expect(writes).toHaveLength(0);

    await pressInMenu(report.name, 'Delete report');
    await userEvent.click(button('Delete report'));

    expect(await screen.findByText('Report deleted')).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: report.name })).not.toBeInTheDocument()
    );

    await userEvent.click(button('Undo'));

    expect(await screen.findByText('Report restored')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: report.name })).toBeInTheDocument();
  });
});

describe('ReportFormDrawer', () => {
  const openForm = async () => {
    const rendered = await openList();

    await userEvent.click(button('Schedule report'));
    await screen.findByRole('dialog', { name: 'Schedule a report' });

    return rendered;
  };

  it('schedules a report for one app each month, and opens it', async () => {
    const { writes } = mockRaspReports();
    const { router } = await openForm();

    await userEvent.type(nameField(), ' Board ');
    await choose('Apps', 'Wallet');
    await userEvent.click(form().getByRole('radio', { name: 'Monthly' }));
    await choose('Day of the month', 'Last day');
    await choose(`Time (${ZONE})`, '17:00');
    await userEvent.type(recipientsField(), 'ana@example.com{Enter}');
    await userEvent.click(form().getByRole('button', { name: 'Schedule report' }));

    expect(await screen.findByText('Report scheduled')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Board' })).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(/\/rasp\/reports\/.+/);

    expect(writes).toEqual([
      {
        method: 'POST',
        path: 'reports',
        body: {
          name: 'Board',
          appIds: [WALLET],
          cadence: 'monthly',
          weekday: 0,
          monthDay: 'last',
          hour: 17,
          timezone: ZONE,
          recipients: ['ana@example.com'],
        },
      },
    ]);
  });

  it('saves nothing when a filled in form is cancelled', async () => {
    const { writes } = mockRaspReports();

    await openForm();
    await userEvent.type(nameField(), 'Board');
    await userEvent.type(recipientsField(), 'ana@example.com{Enter}');
    await userEvent.click(form().getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(writes).toEqual([]);
  });

  it('asks for a day only when the frequency has one', async () => {
    mockRaspReports();
    await openForm();

    expect(form().getByRole('combobox', { name: 'Day' })).toHaveTextContent('Monday');

    await userEvent.click(form().getByRole('radio', { name: 'Daily' }));
    expect(form().queryByRole('combobox', { name: /^Day/ })).not.toBeInTheDocument();

    await userEvent.click(form().getByRole('radio', { name: 'Monthly' }));
    expect(form().queryByRole('combobox', { name: 'Day' })).not.toBeInTheDocument();
    expect(form().getByRole('combobox', { name: 'Day of the month' })).toHaveTextContent('1st');
  });

  it('names what is missing or wrong, and saves nothing', async () => {
    const { writes } = mockRaspReports();

    await openForm();

    const submit = () => userEvent.click(form().getByRole('button', { name: 'Schedule report' }));

    await submit();
    expect(nameField()).toHaveAccessibleDescription('Name is required');
    expect(recipientsField()).toHaveAccessibleDescription('Add at least one recipient');

    await userEvent.type(recipientsField(), 'ana@example');
    await submit();

    expect(recipientsField()).toHaveAccessibleDescription(
      'ana@example is not a full email address'
    );

    expect(writes).toHaveLength(0);
  });

  it('says that a name is taken, and keeps what was filled in', async () => {
    mockRaspReports();
    server.use(http.post(RASP_REPORTS_URLS.reports, () => raspRefusal(409, 'report_name_taken')));

    await openForm();
    await userEvent.type(nameField(), 'Board');
    await userEvent.type(recipientsField(), 'ana@example.com{Enter}');
    await userEvent.click(form().getByRole('button', { name: 'Schedule report' }));

    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription('A report with this name already exists')
    );

    expect(nameField()).toHaveValue('Board');
    expect(chips()).toEqual(['ana@example.com']);
  });

  it('adds addresses by Enter, comma, paste and leaving, and takes them away', async () => {
    mockRaspReports();
    await openForm();

    await userEvent.type(recipientsField(), 'a@x.com{Enter}b@x.com,');
    await userEvent.paste('c@x.com; A@x.com d@x.com');
    await userEvent.type(recipientsField(), 'e@x.com');
    await userEvent.tab();

    expect(chips()).toEqual(['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com', 'e@x.com']);

    await userEvent.type(recipientsField(), '{Backspace}');
    await userEvent.click(form().getByRole('button', { name: 'Remove b@x.com' }));

    expect(chips()).toEqual(['a@x.com', 'c@x.com', 'd@x.com']);
  });

  it('edits a report from its saved values, against the revision it read', async () => {
    const report = buildRaspReport({
      revision: 4,
      weekday: 2,
      timezone: 'America/New_York',
      appIds: ['com.a', 'com.b'],
    });

    const { writes } = mockRaspReports({ reports: [report] });

    await openList();
    await pressInMenu(report.name, 'Edit');
    await screen.findByRole('dialog', { name: 'Edit report' });

    expect(nameField()).toHaveValue(report.name);
    expect(form().getByRole('combobox', { name: 'Day' })).toHaveTextContent('Wednesday');
    expect(form().getByRole('combobox', { name: 'Apps' })).toHaveTextContent('The 2 apps');
    expect(chips()).toEqual(report.recipients);

    await choose('Time (America/New_York)', '09:00');
    await userEvent.click(form().getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Report updated')).toBeInTheDocument();
    await waitFor(() => expect(rowOf(report.name)).toHaveTextContent('Weekly, Wednesday, 09:00'));

    expect(writes[0]).toMatchObject({
      method: 'PATCH',
      path: `reports/${report.id}`,
      body: { revision: 4, hour: 9, timezone: 'America/New_York', appIds: ['com.a', 'com.b'] },
    });
  });

  it('says that someone else changed the report meanwhile', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });
    server.use(http.patch(RASP_REPORTS_URLS.report, () => raspRefusal(409, 'changed_meanwhile')));

    await openList();
    await pressInMenu(report.name, 'Edit');
    await userEvent.click(await screen.findByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText(akMT('rasp.reports.form.errors.changedMeanwhile'))
    ).toBeInTheDocument();
  });
});

describe('RaspReportPage', () => {
  const figure = (id: string) => document.querySelector(`[data-test-rasp-figure="${id}"]`);

  it('shows the figures of the period against the one before', async () => {
    const report = buildRaspReport();

    const quiet = buildRaspReportApp({
      detections: 0,
      devicesAffected: 0,
      blocked: 0,
      blockedShare: null,
      topDetection: null,
    });

    const loud = buildRaspReportApp();

    mockRaspReports({
      reports: [report],
      period: buildRaspReportPeriod({ apps: [loud, quiet] }),
    });

    await openReport(report.id);

    expect(screen.getByRole('heading', { level: 1, name: report.name })).toBeInTheDocument();
    expect(screen.getByText('9 – 15 Nov')).toBeInTheDocument();
    expect(screen.getByText('Changes are against 2 – 8 Nov.')).toBeInTheDocument();
    expect(figure('detections')).toHaveTextContent('40−20%across 1 app');
    expect(figure('devices')).toHaveTextContent('120%');
    expect(figure('blocked')).toHaveTextContent('25%+5 pts10 detections');
    expect(figure('apps')).toHaveTextContent('21 without detections');

    expect(
      screen.getByRole('button', { name: '9 Nov: 30 detections. Critical 30' })
    ).toBeInTheDocument();

    expect(rowOf(loud.appId)).toHaveTextContent('401225%Rooted device');
    expect(rowOf(quiet.appId)).toHaveTextContent('00——');
  });

  it('says that there is nothing to compare with or to rank', async () => {
    const report = buildRaspReport();

    mockRaspReports({
      reports: [report],
      period: buildRaspReportPeriod({
        detections: 0,
        blockedShare: null,
        previous: null,
        topDetections: [],
        apps: [],
      }),
    });

    await openReport(report.id);

    expect(screen.getByText(akMT('rasp.reports.period.changeNone'))).toBeInTheDocument();
    expect(screen.getByText('No detections in this period.')).toBeInTheDocument();
    expect(screen.getByText('No protected apps yet')).toBeInTheDocument();
    expect(figure('blocked')).toHaveTextContent('—');
  });

  it('downloads the period under the name of the report', async () => {
    const report = buildRaspReport();
    const { writes } = mockRaspReports({ reports: [report] });

    await openReport(report.id);
    await userEvent.click(button('Download CSV'));

    expect(await screen.findByText('Download started')).toBeInTheDocument();
    expect(saveAs).toHaveBeenCalledExactlyOnceWith(expect.any(Blob), `${report.name}.csv`);
    expect(writes).toHaveLength(0);
  });

  it('says why a download was refused, and saves nothing', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });
    server.use(http.get(RASP_REPORTS_URLS.download, () => raspRefusal(503, 'unavailable')));

    await openReport(report.id);
    await userEvent.click(button('Download CSV'));

    expect(await screen.findByText('unavailable')).toBeInTheDocument();
    expect(saveAs).not.toHaveBeenCalled();
  });

  it('keeps the header when the figures were refused, and says so once', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });
    server.use(http.get(RASP_REPORTS_URLS.period, () => raspRefusal(503, 'unavailable')));

    await renderAtRoute(`${REPORTS}/${report.id}`);

    expect(await screen.findByText('503 unavailable')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: report.name })).toBeVisible();
  });

  it('says that a report does not exist', async () => {
    mockRaspReports({ reports: [] });
    await renderAtRoute(`${REPORTS}/gone`);
    expect(await screen.findByText('404 report_unknown')).toBeInTheDocument();
  });

  it('goes back to the list once the report is deleted', async () => {
    const report = buildRaspReport();

    mockRaspReports({ reports: [report] });

    const { router } = await openReport(report.id);

    await pressInMenu(report.name, 'Delete report');
    await userEvent.click(button('Delete report'));

    await waitFor(() => expect(router.state.location.pathname).toBe(REPORTS));
    expect(await screen.findByText('No reports yet')).toBeInTheDocument();
  });

  it('is where the address Reports had under Integrations leads', async () => {
    mockRaspReports();

    const { router } = await renderAtRoute('/dashboard/rasp/integrations/reports');

    await waitFor(() => expect(router.state.location.pathname).toBe(REPORTS));
  });
});
