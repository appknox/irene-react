import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspQuarantineRow, buildRaspQuarantineSummary } from '@tests/factories/rasp-installs';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspInstallsSection, RASP_INSTALLS_URLS } from '@tests/rasp/installs';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const QUARANTINE = '/dashboard/rasp/installs/quarantine';

/** One key figure, found by what it counts among the tiles rather than the panels' headings. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const refusalRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

/** A body of `count` reports, as a refused batch carries them. */
const batchOf = (count: number) => ({
  body: JSON.stringify(Array.from({ length: count }, () => ({}))),
});

describe('RaspQuarantinePage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  it('opens on the Quarantine tab, under the Installs header', async () => {
    mockRaspInstallsSection();

    await renderAtRoute(QUARANTINE);

    expect(
      await screen.findByRole('heading', { level: 1, name: akMT('rasp.installs.title') })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('tab', { name: akMT('rasp.installs.tabs.quarantine') })
    ).toHaveAttribute('aria-selected', 'true');

    expect(screen.getByText(akMT('rasp.installs.quarantine.intro'))).toBeInTheDocument();
  });

  it('lists each refusal with what it tried and how many reports it holds', async () => {
    const [replay, other] = [
      buildRaspQuarantineRow({ reasonCode: 'install_unknown', payload: batchOf(3) }),
      buildRaspQuarantineRow({ reasonCode: 'debug_build', payload: { body: 'not json' } }),
    ];

    mockRaspInstallsSection({ quarantine: [replay, other] });

    await renderAtRoute(QUARANTINE);

    await screen.findByRole('table');

    const [first, second] = refusalRows();

    expect(within(first).getByTitle(replay.installId)).toHaveTextContent(
      `${replay.installId.slice(0, 16)}…`
    );

    expect(first.querySelector('[data-test-rasp-status-chip="blocked"]')).toHaveTextContent(
      'install_unknown'
    );

    expect(first).toHaveTextContent(akMT('rasp.installs.quarantine.reasons.install_unknown'));
    expect(first).toHaveTextContent(akMT('rasp.installs.quarantine.reportsCount', { count: 3 }));

    expect(second).toHaveTextContent('debug_build');
    expect(second).toHaveTextContent(akMT('rasp.installs.quarantine.reportsCount', { count: 1 }));
  });

  it('counts the refusals, the reports held and names the last reason', async () => {
    const rows = [
      buildRaspQuarantineRow({ reasonCode: 'cert_mismatch', payload: batchOf(4) }),
      buildRaspQuarantineRow({ payload: batchOf(2) }),
    ];

    const { quarantineSummary } = mockRaspInstallsSection({
      quarantine: rows,
      quarantineSummary: buildRaspQuarantineSummary({ total: 14 }),
    });

    await renderAtRoute(QUARANTINE);

    await waitFor(() =>
      expect(tile(akMT('rasp.installs.quarantine.reportsHeld'))).toHaveTextContent('6')
    );

    expect(tile(akMT('rasp.installs.quarantine.refusedInstalls'))).toHaveTextContent(
      String(quarantineSummary.total)
    );

    expect(tile(akMT('rasp.installs.quarantine.lastRefusal'))).toHaveTextContent('cert_mismatch');

    expect(
      screen.getByText(akMT('rasp.installs.quarantine.shown', { shown: 2, total: 14 }))
    ).toBeInTheDocument();
  });

  it('breaks the refusals down by reason, summing them when no total is given', async () => {
    mockRaspInstallsSection({
      quarantineSummary: { counts: { cert_mismatch: 9, install_unknown: 3 } },
    });

    await renderAtRoute(QUARANTINE);

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-rasp-quarantine-reason]')).toHaveLength(2)
    );

    const [largest, smaller] = document.querySelectorAll('[data-test-rasp-quarantine-reason]');

    expect(largest).toHaveTextContent('cert_mismatch9');
    expect(smaller).toHaveTextContent('install_unknown3');

    expect(
      screen.getByRole('progressbar', {
        name: akMT('rasp.installs.quarantine.reasonShare', {
          reason: 'cert_mismatch',
          count: 9,
          total: 12,
        }),
      })
    ).toHaveAttribute('value', '75');

    expect(
      screen.getByText(akMT('rasp.installs.quarantine.panelNote', { count: 12 }))
    ).toBeInTheDocument();
  });

  it('reads the reasons under the name the console it replaces read them by', async () => {
    mockRaspInstallsSection({ quarantineSummary: { reasons: { install_revoked: 2 } } });

    await renderAtRoute(QUARANTINE);

    await waitFor(() =>
      expect(document.querySelector('[data-test-rasp-quarantine-reason]')).toHaveTextContent(
        'install_revoked2'
      )
    );
  });

  it('says nothing was refused while the quarantine is empty', async () => {
    mockRaspInstallsSection({ quarantine: [], quarantineSummary: { counts: {} } });

    await renderAtRoute(QUARANTINE);

    expect(
      await screen.findByText(akMT('rasp.installs.quarantine.emptyTitle'))
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.installs.quarantine.byReasonEmpty'))).toBeInTheDocument();
    expect(screen.getByText(akMT('rasp.installs.quarantine.lastRefusalNone'))).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it("quotes each read's refusal, and reads the refusals again on retry", async () => {
    mockRaspInstallsSection();

    let refused = true;

    server.use(
      http.get(RASP_INSTALLS_URLS.quarantine, () =>
        refused
          ? raspRefusal(403, 'scope_missing', 'quarantine:read is required')
          : HttpResponse.json({ rows: [buildRaspQuarantineRow()] })
      ),
      http.get(RASP_INSTALLS_URLS.quarantineSummary, () =>
        raspRefusal(403, 'scope_missing', 'quarantine:read is required')
      )
    );

    await renderAtRoute(QUARANTINE);

    await waitFor(() =>
      expect(screen.getAllByText('403 scope_missing quarantine:read is required')).toHaveLength(2)
    );

    expect(
      tile(akMT('rasp.installs.quarantine.refusedInstalls'))?.querySelector(
        '[data-test-rasp-stat-tile-value]'
      )
    ).toHaveTextContent(akMT('rasp.common.none'));

    refused = false;
    await userEvent.click(screen.getAllByRole('button', { name: akMT('retry') })[0]);

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});
