import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspHealth, buildRaspTenantReadiness } from '@tests/factories/rasp-installs';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspInstallsSection, RASP_INSTALLS_URLS } from '@tests/rasp/installs';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const HEALTH = '/dashboard/rasp/installs/health';

/** One key figure, found by what it counts. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const readinessPanel = () =>
  screen
    .getByRole('heading', { level: 2, name: akMT('rasp.installs.health.readiness') })
    .closest<HTMLElement>('[data-test-rasp-panel]');

describe('RaspHealthPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  it('opens on the Health tab, under the Installs header', async () => {
    mockRaspInstallsSection();

    await renderAtRoute(HEALTH);

    expect(
      await screen.findByRole('heading', { level: 1, name: akMT('rasp.installs.title') })
    ).toBeInTheDocument();

    expect(screen.getByRole('tab', { name: akMT('rasp.installs.tabs.health') })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('shows the five signals, the reporting and silent ones as shares of the registered', async () => {
    const health = buildRaspHealth({
      installsRegistered: 200,
      installsReporting24h: 195,
      installsSilent24h: 5,
    });

    mockRaspInstallsSection({ health });

    await renderAtRoute(HEALTH);

    await waitFor(() =>
      expect(tile(akMT('rasp.installs.health.reporting'))).toHaveTextContent('195')
    );

    expect(tile(akMT('rasp.installs.health.reporting'))).toHaveTextContent(
      akMT('rasp.installs.health.reportingHint', { share: '97.5%', total: 200 })
    );

    expect(tile(akMT('rasp.installs.health.silent'))).toHaveTextContent(
      akMT('rasp.installs.health.silentHint', { share: '2.5%' })
    );

    expect(tile(akMT('rasp.installs.health.gaps'))).toHaveTextContent(String(health.telemetryGaps));

    expect(tile(akMT('rasp.installs.health.versions'))).toHaveTextContent(
      String(health.policyVersionsServed)
    );

    expect(tile(akMT('rasp.installs.health.events'))).toHaveTextContent(
      health.events24h.toLocaleString('en-US')
    );

    expect(document.querySelector('[data-test-rasp-health-note]')).toHaveTextContent(
      akMT('rasp.installs.health.note', {
        label: health.label,
        time: dayjs(health.computedAt).format('HH:mm:ss'),
      })
    );
  });

  it('leaves the shares unknown while no install is registered', async () => {
    mockRaspInstallsSection({
      health: buildRaspHealth({
        installsRegistered: 0,
        installsReporting24h: 0,
        installsSilent24h: 0,
      }),
    });

    await renderAtRoute(HEALTH);

    await waitFor(() =>
      expect(tile(akMT('rasp.installs.health.silent'))).toHaveTextContent(
        akMT('rasp.installs.health.silentHint', { share: akMT('rasp.common.unknown') })
      )
    );
  });

  it('reads the tenant ready when it is active and holds its signing key', async () => {
    const { readiness } = mockRaspInstallsSection();

    await renderAtRoute(HEALTH);

    await waitFor(() => expect(readinessPanel()).toHaveTextContent(readiness.name));

    const panel = readinessPanel();

    expect(panel?.querySelector('[data-test-rasp-status-chip="ok"]')).toHaveTextContent(
      akMT('rasp.installs.health.ready')
    );

    expect(panel).toHaveTextContent(akMT('rasp.installs.health.signingKeyReady'));
  });

  it('reads the tenant not ready while its signing key is pending', async () => {
    mockRaspInstallsSection({
      readiness: buildRaspTenantReadiness({ signingKeyReady: false }),
    });

    await renderAtRoute(HEALTH);

    await waitFor(() =>
      expect(readinessPanel()).toHaveTextContent(akMT('rasp.installs.health.signingKeyPending'))
    );

    expect(
      readinessPanel()?.querySelector('[data-test-rasp-status-chip="warned"]')
    ).toHaveTextContent(akMT('rasp.installs.health.notReady'));
  });

  it("quotes the health read's refusal and still shows the readiness", async () => {
    const { readiness } = mockRaspInstallsSection();

    let refused = true;

    server.use(
      http.get(RASP_INSTALLS_URLS.health, () =>
        refused
          ? raspRefusal(403, 'scope_missing', 'events:read is required')
          : HttpResponse.json(buildRaspHealth())
      )
    );

    await renderAtRoute(HEALTH);

    expect(
      await screen.findByText('403 scope_missing events:read is required')
    ).toBeInTheDocument();

    await waitFor(() => expect(readinessPanel()).toHaveTextContent(readiness.name));

    refused = false;
    await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

    expect(await screen.findByText(akMT('rasp.installs.health.reporting'))).toBeInTheDocument();
  });

  it("quotes the readiness read's refusal", async () => {
    mockRaspInstallsSection();
    server.use(http.get(RASP_INSTALLS_URLS.readiness, () => raspRefusal(404, 'tenant_unknown')));

    await renderAtRoute(HEALTH);

    expect(await screen.findByText('404 tenant_unknown')).toBeInTheDocument();
  });
});
