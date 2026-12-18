import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspReport } from '@tests/factories/rasp-integrations';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspIntegrationsSection, RASP_INTEGRATIONS_URLS } from '@tests/rasp/integrations';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const REPORTS = '/dashboard/rasp/integrations/reports';

/** A member who reads events and writes policy, which scheduling a report needs. */
const WRITER = ['events:read', 'policy:write'];

/** One key figure, found by what it counts. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const reportsTable = () =>
  screen.getByRole('table', { name: akMT('rasp.integrations.reports.tableCaption') });

/** Opens the reports and waits for the table to answer. */
const openReports = async () => {
  const rendered = await renderAtRoute(REPORTS);

  await screen.findByRole('table', { name: akMT('rasp.integrations.reports.tableCaption') });

  return rendered;
};

describe('RaspReportsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: WRITER });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the section header and marks the Reports tab', async () => {
    mockRaspIntegrationsSection();

    await openReports();

    expect(
      screen.getByRole('heading', { level: 1, name: akMT('rasp.integrations.title') })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();

    expect(
      screen.getByRole('tab', { name: akMT('rasp.integrations.tabs.reports') })
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('counts the reports by cadence, and those never sent', async () => {
    mockRaspIntegrationsSection({
      reports: [
        buildRaspReport({ cadence: 'daily' }),
        buildRaspReport({ cadence: 'monthly', lastSentAt: null }),
        buildRaspReport({ cadence: 'monthly' }),
      ],
    });

    await openReports();

    expect(tile(akMT('rasp.integrations.reports.scheduled'))).toHaveTextContent(
      akMT('rasp.integrations.reports.cadenceSummary', { daily: 1, weekly: 0, monthly: 2 })
    );

    expect(tile(akMT('rasp.integrations.reports.neverSent'))).toHaveTextContent('1');
  });

  it('lists every report with its cadence, recipients, format and last send', async () => {
    const sent = buildRaspReport({ recipients: [faker.internet.email(), faker.internet.email()] });
    const unsent = buildRaspReport({ lastSentAt: null, recipients: [] });

    mockRaspIntegrationsSection({ reports: [sent, unsent] });

    await openReports();

    const [first, second] = within(reportsTable()).getAllByRole('row').slice(1);

    expect(first).toHaveTextContent(sent.name);
    expect(first).toHaveTextContent(sent.cadence);
    expect(first).toHaveTextContent(sent.recipients.join(', '));
    expect(first).toHaveTextContent(sent.format);

    expect(second).toHaveTextContent(akMT('rasp.integrations.reports.never'));
    expect(second).toHaveTextContent(akMT('rasp.common.none'));
  });

  it('says when no report is scheduled', async () => {
    mockRaspIntegrationsSection({ reports: [] });

    await renderAtRoute(REPORTS);

    expect(
      await screen.findByText(akMT('rasp.integrations.reports.emptyTitle'))
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.integrations.reports.emptyHint'))).toBeInTheDocument();
  });

  it('stands placeholders in while the reports are read', async () => {
    mockRaspIntegrationsSection();
    server.use(http.get(RASP_INTEGRATIONS_URLS.reports, () => delay('infinite')));

    await renderAtRoute(REPORTS);

    expect(await screen.findAllByRole('status')).not.toHaveLength(0);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('quotes the refusal of the reports', async () => {
    mockRaspIntegrationsSection();
    server.use(http.get(RASP_INTEGRATIONS_URLS.reports, () => raspRefusal(403, 'scope_missing')));

    await renderAtRoute(REPORTS);

    expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
  });

  it('renders a report through the authenticated client and saves it as a file', async () => {
    const report = buildRaspReport();
    const saved: string[] = [];
    const authorizations: (string | null)[] = [];

    mockRaspIntegrationsSection({ reports: [report] });

    server.use(
      http.get(RASP_INTEGRATIONS_URLS.render, ({ request }) => {
        authorizations.push(request.headers.get('authorization'));

        return new HttpResponse('threatId,events\n', { headers: { 'Content-Type': 'text/csv' } });
      })
    );

    URL.createObjectURL = vi.fn(() => 'blob:report');
    URL.revokeObjectURL = vi.fn();

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      saved.push(this.download);
    });

    await openReports();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('rasp.integrations.reports.renderLabel', { name: report.name }),
      })
    );

    await waitFor(() => expect(saved).toEqual([`${report.name}.${report.format}`]));
    expect(authorizations[0]).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:report');
  });

  it("quotes a render's refusal", async () => {
    const report = buildRaspReport({ format: 'pdf' });

    mockRaspIntegrationsSection({ reports: [report] });

    server.use(
      http.get(RASP_INTEGRATIONS_URLS.render, () =>
        raspRefusal(400, 'pdf_renderer_not_built', 'csv only in v1')
      )
    );

    await openReports();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('rasp.integrations.reports.renderLabel', { name: report.name }),
      })
    );

    expect(await screen.findByText('pdf_renderer_not_built — csv only in v1')).toBeInTheDocument();
  });

  it('deletes a report and reads the reports again', async () => {
    const report = buildRaspReport();
    const deleted: string[] = [];

    mockRaspIntegrationsSection({ reports: [report] });

    server.use(
      http.delete(RASP_INTEGRATIONS_URLS.report, ({ request }) => {
        deleted.push(new URL(request.url).pathname);
        mockRaspIntegrationsSection({ reports: [] });

        return HttpResponse.json({ ok: true });
      })
    );

    await openReports();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('rasp.integrations.reports.deleteLabel', { name: report.name }),
      })
    );

    await waitFor(() => expect(deleted[0]).toMatch(new RegExp(`/reports/${report.id}$`)));

    expect(
      await screen.findByText(akMT('rasp.integrations.reports.emptyTitle'))
    ).toBeInTheDocument();
  });

  it('schedules a report with its cadence and recipients, then clears the name', async () => {
    const bodies: unknown[] = [];
    const name = faker.lorem.words(2);
    const recipients = [faker.internet.email(), faker.internet.email()];

    mockRaspIntegrationsSection();

    server.use(
      http.post(RASP_INTEGRATIONS_URLS.reports, async ({ request }) => {
        bodies.push(await request.json());

        return HttpResponse.json({ report: { id: faker.string.uuid(), name } });
      })
    );

    await openReports();

    const schedule = screen.getByRole('button', {
      name: akMT('rasp.integrations.reports.form.submit'),
    });

    expect(schedule).toBeDisabled();

    await userEvent.type(
      screen.getByLabelText(akMT('rasp.integrations.reports.form.name')),
      `  ${name}  `
    );

    await userEvent.type(
      screen.getByLabelText(akMT('rasp.integrations.reports.form.recipients')),
      ` ${recipients[0]}, ,${recipients[1]} `
    );

    await userEvent.click(schedule);

    await waitFor(() =>
      expect(bodies).toEqual([{ name, cadence: 'weekly', recipients, format: 'csv' }])
    );

    await waitFor(() =>
      expect(screen.getByLabelText(akMT('rasp.integrations.reports.form.name'))).toHaveValue('')
    );
  });

  it("quotes a schedule's refusal", async () => {
    mockRaspIntegrationsSection();

    server.use(http.post(RASP_INTEGRATIONS_URLS.reports, () => raspRefusal(403, 'scope_missing')));

    await openReports();

    await userEvent.type(
      screen.getByLabelText(akMT('rasp.integrations.reports.form.name')),
      faker.lorem.word()
    );

    await userEvent.click(
      screen.getByRole('button', { name: akMT('rasp.integrations.reports.form.submit') })
    );

    expect(await screen.findByText('scope_missing')).toBeInTheDocument();
  });

  it('offers no scheduling or deleting to a member who cannot write policy', async () => {
    const report = buildRaspReport();

    mockRaspMe({ scopes: ['events:read'] });
    mockRaspIntegrationsSection({ reports: [report] });

    await openReports();

    expect(
      screen.getByRole('button', {
        name: akMT('rasp.integrations.reports.renderLabel', { name: report.name }),
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: akMT('rasp.integrations.reports.deleteLabel', { name: report.name }),
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('link', { name: akMT('rasp.integrations.reports.schedule') })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('heading', { name: akMT('rasp.integrations.reports.form.title') })
    ).not.toBeInTheDocument();
  });

  it('states what every report measures, and that protection stays on the device', async () => {
    mockRaspIntegrationsSection();

    await openReports();

    expect(
      screen.getByText(akMT('rasp.integrations.reports.honesty.protectionText'))
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('rasp.integrations.reports.honesty.measuredText'))
    ).toBeInTheDocument();
  });

  it('leads to the schedule form from the panel', async () => {
    mockRaspIntegrationsSection();

    const { router } = await openReports();

    await userEvent.click(
      screen.getByRole('link', { name: akMT('rasp.integrations.reports.schedule') })
    );

    await waitFor(() => expect(router.state.location.hash).toBe('rasp-schedule-report'));
  });
});
