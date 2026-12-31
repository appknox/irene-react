import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { buildRaspLicence, buildRaspLicenceKeyStatus } from '@tests/factories/rasp-settings';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspSettingsSection, RASP_SETTINGS_URLS } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const LICENSING = '/dashboard/rasp/licensing';

/** Every licence scope, as the tenant's licensing admin holds them. */
const LICENCE_ADMIN = ['licence:read', 'licence:issue', 'licence:revoke'];

const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

/** One key figure, found by what it counts. */
const tile = (label: string) =>
  screen.getByText(label).closest<HTMLElement>('[data-test-rasp-stat-tile]');

const ledger = () =>
  screen.getByRole('table', { name: akMT('rasp.settings.licensing.ledger.title') });

/** Opens Licensing and waits for the ledger's panel. */
const openLicensing = async () => {
  const rendered = await renderAtRoute(LICENSING);

  await screen.findByRole('heading', {
    level: 2,
    name: akMT('rasp.settings.licensing.ledger.title'),
  });

  return rendered;
};

describe('RaspLicensingPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe({ scopes: LICENCE_ADMIN });
  });

  it('says first that expiry never stops apps in the field from protecting', async () => {
    mockRaspSettingsSection();

    await openLicensing();

    expect(
      screen.getByRole('heading', { level: 1, name: akMT('rasp.settings.licensing.title') })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.settings.licensing.ladder'))).toBeInTheDocument();
  });

  describe('the key figures', () => {
    it('counts the active entitlements, those ending within 30 days, and the lapsed', async () => {
      const soon = buildRaspLicence({ endsAt: daysFromNow(10) });

      const licences = [
        soon,
        buildRaspLicence(),
        buildRaspLicence({ endsAt: daysFromNow(-3) }),
        buildRaspLicence({ state: 'revoked' }),
      ];

      mockRaspSettingsSection({ licences });

      await openLicensing();

      await waitFor(() =>
        expect(tile(akMT('rasp.settings.licensing.tiles.active'))).toHaveTextContent('2')
      );

      expect(tile(akMT('rasp.settings.licensing.tiles.active'))).toHaveTextContent(
        akMT('rasp.settings.licensing.tiles.activeHint', { count: licences.length })
      );

      expect(tile(akMT('rasp.settings.licensing.tiles.endingSoon'))).toHaveTextContent(
        `1${soon.appId}, ${soon.platform}`
      );

      expect(tile(akMT('rasp.settings.licensing.tiles.lapsed'))).toHaveTextContent('2');
    });

    it('says when nothing active ends within 30 days', async () => {
      mockRaspSettingsSection({ licences: [buildRaspLicence()] });

      await openLicensing();

      expect(
        await screen.findByText(akMT('rasp.settings.licensing.tiles.endingSoonNone'))
      ).toBeInTheDocument();
    });

    it('leaves every figure unknown when the ledger is refused', async () => {
      mockRaspMe({ scopes: ['apps:read'] });
      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.licences, () =>
          raspRefusal(403, 'scope_missing', 'licence:read is required.')
        )
      );

      await openLicensing();

      expect(
        await screen.findByText(/scope_missing licence:read is required\./)
      ).toBeInTheDocument();

      expect(screen.getAllByText(akMT('rasp.common.unknown'))).toHaveLength(3);
    });
  });

  describe('the signing key', () => {
    it('lists each key with its custody, and names the custody ladder', async () => {
      const keys = buildRaspLicenceKeyStatus();

      mockRaspSettingsSection({ licenceKeys: keys });

      await openLicensing();

      const table = await screen.findByRole('table', {
        name: akMT('rasp.settings.licensing.keys.caption'),
      });

      expect(within(table).getByText(keys.theKeys[0].keyId)).toBeInTheDocument();
      expect(within(table).getByText(keys.theKeys[0].custody)).toBeInTheDocument();
      expect(screen.getByText(keys.theLadder)).toBeInTheDocument();
    });

    it('says when no key exists yet', async () => {
      mockRaspSettingsSection({ licenceKeys: buildRaspLicenceKeyStatus({ theKeys: [] }) });

      await openLicensing();

      expect(
        await screen.findByText(akMT('rasp.settings.licensing.keys.emptyTitle'))
      ).toBeInTheDocument();
    });

    it('quotes a refused read of the keys', async () => {
      mockRaspSettingsSection();

      server.use(http.get(RASP_SETTINGS_URLS.licenceKeys, () => raspRefusal(403, 'scope_missing')));

      await openLicensing();

      expect(await screen.findByText('403 scope_missing')).toBeInTheDocument();
    });
  });

  describe('granting an entitlement', () => {
    it('sends the grant, empties the form and reads the ledger again', async () => {
      let sent: unknown;
      let reads = 0;

      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.licences, () => {
          reads += 1;

          return HttpResponse.json({ licences: [] });
        }),
        http.post(RASP_SETTINGS_URLS.licences, async ({ request }) => {
          sent = await request.json();

          return HttpResponse.json({ licence: buildRaspLicence() });
        })
      );

      await openLicensing();

      const account = screen.getByLabelText(akMT('rasp.settings.licensing.grant.account'));

      const grant = screen.getByRole('button', {
        name: akMT('rasp.settings.licensing.grant.submit'),
      });

      expect(grant).toBeDisabled();

      await userEvent.type(account, 'example-bank');

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.settings.licensing.grant.appId')),
        'com.example.wallet'
      );

      await userEvent.click(grant);

      await waitFor(() =>
        expect(sent).toEqual({
          account: 'example-bank',
          appId: 'com.example.wallet',
          platform: '*',
          bundle: '',
          endsAt: null,
        })
      );

      await waitFor(() => expect(reads).toBe(2));
      expect(account).toHaveValue('');
    });

    it('quotes the refusal of a grant, reason first', async () => {
      mockRaspSettingsSection();

      server.use(
        http.post(RASP_SETTINGS_URLS.licences, () =>
          raspRefusal(400, 'ends_at_invalid', 'invalid request')
        )
      );

      await openLicensing();

      await userEvent.type(
        screen.getByLabelText(akMT('rasp.settings.licensing.grant.account')),
        'example-bank'
      );

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.licensing.grant.submit') })
      );

      expect(await screen.findByText('ends_at_invalid — invalid request')).toBeInTheDocument();
    });

    it('offers no grant to a member without licence:issue', async () => {
      mockRaspMe({ scopes: ['licence:read'] });
      mockRaspSettingsSection({ licences: [] });

      await openLicensing();

      expect(
        await screen.findByText(akMT('rasp.settings.licensing.ledger.emptyHint'))
      ).toBeInTheDocument();

      expect(
        screen.queryByRole('heading', { name: akMT('rasp.settings.licensing.grant.title') })
      ).not.toBeInTheDocument();
    });
  });

  describe('the ledger', () => {
    it('lists each entitlement with the state the verdict would read', async () => {
      const expired = buildRaspLicence({ endsAt: '2020-01-31T23:59:59Z', bundle: '' });

      mockRaspSettingsSection({ licences: [expired] });

      await openLicensing();

      const row = within(await waitFor(ledger)).getAllByRole('row')[1];

      expect(row).toHaveTextContent(expired.appId);
      expect(row).toHaveTextContent('expired');
      expect(row).toHaveTextContent('31 Jan 2020');
    });

    it('tells an issuer how to fill an empty ledger', async () => {
      mockRaspSettingsSection({ licences: [] });

      await openLicensing();

      expect(
        await screen.findByText(akMT('rasp.settings.licensing.ledger.emptyHintIssuer'))
      ).toBeInTheDocument();
    });

    it('holds a placeholder while the ledger is read', async () => {
      mockRaspSettingsSection();
      server.use(http.get(RASP_SETTINGS_URLS.licences, () => delay('infinite')));

      await openLicensing();

      expect(document.querySelector('[data-test-rasp-loading-state]')).toBeInTheDocument();
    });

    it('revokes an entitlement once the member confirms', async () => {
      const licence = buildRaspLicence();
      let revoked = '';

      mockRaspSettingsSection({ licences: [licence] });

      server.use(
        http.post(RASP_SETTINGS_URLS.licenceRevoke, ({ request }) => {
          revoked = new URL(request.url).pathname;

          return HttpResponse.json({ licence: { ...licence, state: 'revoked' } });
        })
      );

      await openLicensing();

      await userEvent.click(
        await screen.findByRole('button', {
          name: akMT('rasp.settings.licensing.ledger.revokeOf', {
            app: licence.appId,
            platform: licence.platform,
          }),
        })
      );

      expect(
        await screen.findByText(
          akMT('rasp.settings.licensing.ledger.revokeQuestion', {
            app: licence.appId,
            platform: licence.platform,
          })
        )
      ).toBeInTheDocument();

      const dialog = screen.getByRole('dialog');

      await userEvent.click(
        within(dialog).getByRole('button', { name: akMT('rasp.settings.licensing.ledger.revoke') })
      );

      await waitFor(() => expect(revoked).toContain(`/licensing/${licence.id}/revoke`));
    });

    it('quotes a refused revocation', async () => {
      const licence = buildRaspLicence();

      mockRaspSettingsSection({ licences: [licence] });

      server.use(
        http.post(RASP_SETTINGS_URLS.licenceRevoke, () =>
          raspRefusal(404, 'licence_not_found', 'not found')
        )
      );

      await openLicensing();

      await userEvent.click(
        await screen.findByRole('button', {
          name: akMT('rasp.settings.licensing.ledger.revokeOf', {
            app: licence.appId,
            platform: licence.platform,
          }),
        })
      );

      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: akMT('rasp.settings.licensing.ledger.revoke'),
        })
      );

      expect(await screen.findByText('404 licence_not_found not found')).toBeInTheDocument();
    });

    it('offers no revoke for a row already revoked', async () => {
      mockRaspSettingsSection({ licences: [buildRaspLicence({ state: 'revoked' })] });

      await openLicensing();
      await waitFor(ledger);

      expect(document.querySelector('[data-test-rasp-licence-revoke]')).not.toBeInTheDocument();
    });

    it('draws no revoke column for a member without licence:revoke', async () => {
      mockRaspMe({ scopes: ['licence:read'] });
      mockRaspSettingsSection({ licences: [buildRaspLicence()] });

      await openLicensing();

      await waitFor(() => expect(within(ledger()).getAllByRole('columnheader')).toHaveLength(8));
      expect(document.querySelector('[data-test-rasp-licence-revoke]')).not.toBeInTheDocument();
    });
  });

  it('names the four refusals the verdict answers with', async () => {
    mockRaspSettingsSection();

    await openLicensing();

    const table = screen.getByRole('table', {
      name: akMT('rasp.settings.licensing.refusals.caption'),
    });

    expect(within(table).getAllByRole('row')).toHaveLength(5);

    expect(
      within(table).getByText(akMT('rasp.settings.licensing.refusals.meaning.license_expired'))
    ).toBeInTheDocument();
  });
});
