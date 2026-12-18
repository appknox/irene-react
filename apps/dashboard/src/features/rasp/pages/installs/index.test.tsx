import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildRaspApprovalRow,
  buildRaspInstallRow,
  buildRaspRiskPage,
  buildRaspRiskRow,
} from '@tests/factories/rasp-installs';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspInstallsSection, RASP_INSTALLS_URLS } from '@tests/rasp/installs';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const INSTALLS = '/dashboard/rasp/installs';

/** The scopes of a member who may ask to revoke or restore an install. */
const OPERATOR_SCOPES = ['apps:read', 'installs:read', 'installs:write', 'events:read'];

/** One key figure, found by what it counts among the tiles rather than the table's headers. */
const tile = (label: string) => {
  const tiles = document.querySelector<HTMLElement>('[data-test-rasp-stat-tiles]');

  if (!tiles) {
    throw new Error('The key figures are not on screen.');
  }

  return within(tiles).getByText(label).closest('[data-test-rasp-stat-tile]');
};

const installRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

/** Opens the installs and waits for the first page to answer. */
const openInstalls = async () => {
  const rendered = await renderAtRoute(INSTALLS);

  await screen.findByRole('table');

  return rendered;
};

describe('RaspInstallsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the header', () => {
    it('names the section, says how fresh its data is, and opens on the Installs tab', async () => {
      mockRaspInstallsSection();

      await openInstalls();

      expect(
        screen.getByRole('heading', { level: 1, name: akMT('rasp.installs.title') })
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.installs.subtitle'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.common.live'))).toBeInTheDocument();

      const tabs = screen.getByRole('tablist', { name: akMT('rasp.installs.sections') });

      expect(
        within(tabs).getByRole('tab', { name: akMT('rasp.installs.tabs.installs') })
      ).toHaveAttribute('aria-selected', 'true');

      expect(
        within(tabs).getByRole('tab', { name: akMT('rasp.installs.tabs.quarantine') })
      ).toHaveAttribute('href', `${INSTALLS}/quarantine`);
    });

    it('reads the installs again on refresh', async () => {
      let reads = 0;

      mockRaspInstallsSection();

      server.use(
        http.get(RASP_INSTALLS_URLS.installs, ({ request }) => {
          if (new URL(request.url).searchParams.get('limit') === '200') {
            reads += 1;
          }

          return HttpResponse.json({ installs: [buildRaspInstallRow()], total: 1 });
        })
      );

      await openInstalls();
      await waitFor(() => expect(reads).toBe(1));

      await userEvent.click(screen.getByRole('button', { name: akMT('rasp.common.refreshNow') }));

      await waitFor(() => expect(reads).toBe(2));
    });
  });

  describe('the key figures', () => {
    it('counts the installs in each state, and the risky ones among those scored', async () => {
      const scored = [
        buildRaspRiskRow({ riskScore: 82, risky: true }),
        buildRaspRiskRow({ riskScore: 12 }),
      ];

      const { counts, risk } = mockRaspInstallsSection({
        counts: { registered: 4812, quarantined: 14, revoked: 5 },
        risk: buildRaspRiskPage({ installs: scored }),
      });

      await openInstalls();

      await waitFor(() =>
        expect(tile(akMT('rasp.installs.list.states.registered'))).toHaveTextContent(
          counts.registered.toLocaleString('en-US')
        )
      );

      expect(tile(akMT('rasp.installs.list.states.quarantined'))).toHaveTextContent(
        String(counts.quarantined)
      );

      expect(tile(akMT('rasp.installs.list.states.revoked'))).toHaveTextContent(
        String(counts.revoked)
      );

      expect(tile(akMT('rasp.installs.list.riskyInstalls'))).toHaveTextContent(
        akMT('rasp.installs.list.riskyHint', {
          count: scored.length,
          rule: risk.formula.riskyWhen,
        })
      );

      expect(
        tile(akMT('rasp.installs.list.riskyInstalls'))?.querySelector(
          '[data-test-rasp-stat-tile-value]'
        )
      ).toHaveTextContent('1');
    });

    it('reads a dash for the risky installs when the risk read is refused', async () => {
      mockRaspInstallsSection();
      server.use(http.get(RASP_INSTALLS_URLS.risk, () => raspRefusal(403, 'scope_missing')));

      await openInstalls();

      await waitFor(() =>
        expect(
          tile(akMT('rasp.installs.list.riskyInstalls'))?.querySelector(
            '[data-test-rasp-stat-tile-value]'
          )
        ).toHaveTextContent(akMT('rasp.common.none'))
      );
    });

    it('leads from the quarantined installs to the quarantine', async () => {
      mockRaspInstallsSection();

      await openInstalls();

      expect(
        screen.getByRole('link', { name: akMT('rasp.installs.list.openQuarantine') })
      ).toHaveAttribute('href', `${INSTALLS}/quarantine`);
    });
  });

  describe('the installs table', () => {
    it('lists each install with its shortened id, app, standing, policy and risk', async () => {
      const install = buildRaspInstallRow({ policyVersionServed: 14, platform: 'android' });
      const unscored = buildRaspInstallRow({ policyVersionServed: null, state: 'quarantined' });
      const score = buildRaspRiskRow({ installId: install.installId, riskScore: 78, risky: true });

      mockRaspInstallsSection({
        installs: [install, unscored],
        risk: buildRaspRiskPage({ installs: [score] }),
      });

      await openInstalls();

      await waitFor(() =>
        expect(installRows()[0].querySelector('[data-test-rasp-install-risk]')).toBeInTheDocument()
      );

      const [first, second] = installRows();

      expect(within(first).getByTitle(install.installId)).toHaveTextContent(
        `${install.installId.slice(0, 16)}…`
      );

      expect(first).toHaveTextContent(install.appId);
      expect(first).toHaveTextContent(`android · ${install.appVersion}`);
      expect(first).toHaveTextContent(akMT('rasp.installs.list.policyVersion', { version: 14 }));

      expect(first.querySelector('[data-test-rasp-status-chip="ok"]')).toHaveTextContent(
        akMT('rasp.installs.list.states.registered')
      );

      expect(first.querySelector('[data-test-rasp-install-risk]')).toHaveTextContent(
        `${score.riskScore}${akMT('rasp.installs.list.riskOutOf')}${akMT('rasp.installs.list.risky')}`
      );

      expect(second.querySelector('[data-test-rasp-install-risk]')).not.toBeInTheDocument();

      expect(second.querySelector('[data-test-rasp-status-chip="warned"]')).toHaveTextContent(
        akMT('rasp.installs.list.states.quarantined')
      );
    });

    it('reads a state the registry does not record as rasp-api spelled it', async () => {
      mockRaspInstallsSection({ installs: [buildRaspInstallRow({ state: 'tombstoned' })] });

      await openInstalls();

      expect(
        installRows()[0].querySelector('[data-test-rasp-status-chip="off"]')
      ).toHaveTextContent('tombstoned');
    });

    it('asks rasp-api for the installs of the state chosen, from the first page', async () => {
      const revoked = buildRaspInstallRow({ state: 'revoked' });

      mockRaspInstallsSection({ installs: [buildRaspInstallRow(), revoked] });

      await openInstalls();

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.installs.list.stateLabel') })
      );

      await userEvent.click(
        await screen.findByRole('option', { name: akMT('rasp.installs.list.states.revoked') })
      );

      await waitFor(() => expect(installRows()).toHaveLength(1));
      expect(installRows()[0]).toHaveTextContent(revoked.appId);
    });

    it('says so when no install is in the state chosen', async () => {
      mockRaspInstallsSection({ installs: [buildRaspInstallRow()] });

      await openInstalls();

      await userEvent.click(
        screen.getByRole('combobox', { name: akMT('rasp.installs.list.stateLabel') })
      );

      await userEvent.click(
        await screen.findByRole('option', { name: akMT('rasp.installs.list.states.revoked') })
      );

      expect(await screen.findByText(akMT('rasp.installs.list.noMatch'))).toBeInTheDocument();
    });

    it('narrows the page to the installs whose id starts with what the member typed', async () => {
      const installs = [buildRaspInstallRow(), buildRaspInstallRow()];

      mockRaspInstallsSection({ installs });

      await openInstalls();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.installs.list.findLabel')),
        installs[1].installId.slice(0, 12).toUpperCase()
      );

      expect(installRows()).toHaveLength(1);
      expect(installRows()[0]).toHaveTextContent(installs[1].appId);
    });

    it('moves to the next page of 200 and back to the first', async () => {
      const offsets: (string | null)[] = [];

      mockRaspInstallsSection();

      server.use(
        http.get(RASP_INSTALLS_URLS.installs, ({ request }) => {
          const params = new URL(request.url).searchParams;

          if (params.get('limit') === '200') {
            offsets.push(params.get('offset'));
          }

          return HttpResponse.json({ installs: [buildRaspInstallRow()], total: 250 });
        })
      );

      await openInstalls();

      expect(
        screen.getByRole('button', { name: akMT('rasp.installs.list.firstPage') })
      ).toBeDisabled();

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.installs.list.nextPage') })
      );

      await waitFor(() => expect(offsets).toContain('200'));

      expect(
        await screen.findByText(
          akMT('rasp.installs.list.range', { from: 201, to: 201, total: 250 })
        )
      ).toBeInTheDocument();

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.installs.list.firstPage') })
      );

      expect(
        await screen.findByText(akMT('rasp.installs.list.range', { from: 1, to: 1, total: 250 }))
      ).toBeInTheDocument();
    });

    it('says how an install appears while the tenant has none', async () => {
      mockRaspInstallsSection({ installs: [] });

      await renderAtRoute(INSTALLS);

      expect(await screen.findByText(akMT('rasp.installs.list.emptyTitle'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.installs.list.emptyHint'))).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it("quotes the registry's refusal, and reads it again on retry", async () => {
      mockRaspInstallsSection();

      let refused = true;

      server.use(
        http.get(RASP_INSTALLS_URLS.installs, () =>
          refused
            ? raspRefusal(403, 'scope_missing', 'installs:read is required')
            : HttpResponse.json({ installs: [buildRaspInstallRow()], total: 1 })
        )
      );

      await renderAtRoute(INSTALLS);

      expect(
        await screen.findByText('403 scope_missing installs:read is required')
      ).toBeInTheDocument();

      refused = false;
      await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

      expect(await screen.findByRole('table')).toBeInTheDocument();
    });

    it('states the risk formula rasp-api serves, and what a revocation reaches', async () => {
      const { risk } = mockRaspInstallsSection();

      await openInstalls();

      const notes = document.querySelector('[data-test-rasp-installs-notes]');

      await waitFor(() => expect(notes).toHaveTextContent(risk.formula.riskyWhen));
      expect(notes).toHaveTextContent(risk.note);
      expect(notes).toHaveTextContent(akMT('rasp.installs.list.revocationNote'));
    });
  });

  describe('revoking and restoring', () => {
    it('offers neither to a member without installs:write', async () => {
      mockRaspInstallsSection({ installs: [buildRaspInstallRow({ state: 'revoked' })] });

      await openInstalls();

      expect(
        screen.queryByRole('button', { name: akMT('rasp.installs.list.revoke') })
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: akMT('rasp.installs.list.restore') })
      ).not.toBeInTheDocument();
    });

    it('asks to revoke an install, and says the request waits for a second approver', async () => {
      const install = buildRaspInstallRow();
      const approval = buildRaspApprovalRow();
      const requested: string[] = [];

      mockRaspMe({ scopes: OPERATOR_SCOPES });
      mockRaspInstallsSection({ installs: [install] });

      server.use(
        http.post(RASP_INSTALLS_URLS.revoke, ({ request }) => {
          requested.push(new URL(request.url).pathname);

          return HttpResponse.json({ approval });
        })
      );

      await openInstalls();

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.installs.list.revoke') })
      );

      expect(
        await screen.findByText(akMT('rasp.installs.list.requested', { id: approval.id }))
      ).toBeInTheDocument();

      expect(requested).toEqual([
        expect.stringContaining(`/installs/${install.id}/revoke-request`),
      ]);

      expect(
        screen.getByRole('link', { name: akMT('rasp.installs.list.openApprovals') })
      ).toHaveAttribute('href', '/dashboard/rasp/approvals');
    });

    it('asks to restore a revoked install', async () => {
      const install = buildRaspInstallRow({ state: 'revoked' });
      const approval = buildRaspApprovalRow({ action: 'install.restore' });
      const requested: string[] = [];

      mockRaspMe({ scopes: OPERATOR_SCOPES });
      mockRaspInstallsSection({ installs: [install] });

      server.use(
        http.post(RASP_INSTALLS_URLS.restore, ({ request }) => {
          requested.push(new URL(request.url).pathname);

          return HttpResponse.json({ approval });
        })
      );

      await openInstalls();

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.installs.list.restore') })
      );

      expect(
        await screen.findByText(akMT('rasp.installs.list.requested', { id: approval.id }))
      ).toBeInTheDocument();

      expect(requested).toEqual([
        expect.stringContaining(`/installs/${install.id}/restore-request`),
      ]);
    });

    it("quotes rasp-api's refusal of a request", async () => {
      mockRaspMe({ scopes: OPERATOR_SCOPES });
      mockRaspInstallsSection();

      server.use(
        http.post(RASP_INSTALLS_URLS.revoke, () =>
          raspRefusal(403, 'scope_missing', 'installs:write is required')
        )
      );

      await openInstalls();

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('rasp.installs.list.revoke') })
      );

      expect(
        await screen.findByText('scope_missing — installs:write is required')
      ).toBeInTheDocument();

      expect(screen.getByText(akMT('rasp.installs.list.requestRefused'))).toBeInTheDocument();
    });
  });
});
