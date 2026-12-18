import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import {
  buildAndroidAppId,
  buildRaspSdkBundle,
  buildRaspSdkIntegration,
  buildSha256,
} from '@tests/factories/rasp-settings';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { mockRaspSettingsSection, RASP_SETTINGS_URLS } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const SDK = '/dashboard/rasp/settings';

/** Opens SDK enrollment and waits for its panel. */
const openSdk = async () => {
  const rendered = await renderAtRoute(SDK);

  await screen.findByRole('heading', { level: 2, name: akMT('rasp.settings.sdk.title') });

  return rendered;
};

const field = (key: 'appId' | 'certSha256' | 'releaseDigest') =>
  screen.getByLabelText(akMT(`rasp.settings.sdk.${key}`));

describe('RaspSdkEnrollmentPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
  });

  describe('the platform choice', () => {
    it('offers Android and shows iOS disabled, saying the API accepts Android only', async () => {
      mockRaspSettingsSection();

      await openSdk();

      const android = await screen.findByRole('radio', {
        name: akMT('rasp.settings.sdk.android'),
      });

      const ios = screen.getByRole('radio', { name: akMT('rasp.settings.sdk.ios') });

      expect(android).toBeChecked();
      expect(ios).toBeDisabled();
      expect(ios).toHaveAccessibleDescription(akMT('rasp.settings.sdk.iosUnavailable'));
    });
  });

  describe('registering a release', () => {
    it('sends the trimmed release as Android and says it stays declared, not verified', async () => {
      const release = buildRaspSdkIntegration();
      let sent: unknown;

      mockRaspSettingsSection();

      server.use(
        http.post(RASP_SETTINGS_URLS.sdkEnrollments, async ({ request }) => {
          sent = await request.json();

          return HttpResponse.json({ integration: release });
        })
      );

      await openSdk();

      await userEvent.type(field('appId'), `  ${release.appId} `);
      await userEvent.type(field('certSha256'), release.certSha256);
      await userEvent.type(field('releaseDigest'), release.releaseDigest);

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.sdk.register') })
      );

      expect(
        await screen.findByText(akMT('rasp.settings.sdk.enrolled', { ref: release.enrollmentRef }))
      ).toBeInTheDocument();

      expect(sent).toEqual({
        appId: release.appId,
        platform: 'android',
        certSha256: release.certSha256,
        releaseDigest: release.releaseDigest,
      });
    });

    it('sends nothing while a field fails its check, and says which', async () => {
      let posts = 0;

      mockRaspSettingsSection();

      server.use(
        http.post(RASP_SETTINGS_URLS.sdkEnrollments, () => {
          posts += 1;

          return HttpResponse.json({});
        })
      );

      await openSdk();

      await userEvent.type(field('appId'), 'wallet');
      await userEvent.type(field('certSha256'), buildSha256().toUpperCase());
      await userEvent.type(field('releaseDigest'), buildSha256());

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.sdk.register') })
      );

      expect(await screen.findByText(akMT('rasp.settings.sdk.appIdInvalid'))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.settings.sdk.digestInvalid'))).toBeInTheDocument();
      expect(posts).toBe(0);
    });

    it('quotes the refusal of an enrollment', async () => {
      mockRaspSettingsSection();

      server.use(
        http.post(RASP_SETTINGS_URLS.sdkEnrollments, () =>
          raspRefusal(409, 'enrollment_exists', 'This release is already registered.')
        )
      );

      await openSdk();

      await userEvent.type(field('appId'), buildAndroidAppId());
      await userEvent.type(field('certSha256'), buildSha256());
      await userEvent.type(field('releaseDigest'), buildSha256());

      await userEvent.click(
        screen.getByRole('button', { name: akMT('rasp.settings.sdk.register') })
      );

      expect(
        await screen.findByText(
          akMT('rasp.settings.sdk.refused', {
            reason: 'enrollment_exists — This release is already registered.',
          })
        )
      ).toBeInTheDocument();
    });

    it('offers no form to a member without enrollments:write, and says why', async () => {
      mockRaspMe({ scopes: ['apps:read'] });
      mockRaspSettingsSection();

      await openSdk();

      expect(await screen.findByText(akMT('rasp.settings.sdk.cannotEnroll'))).toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: akMT('rasp.settings.sdk.register') })
      ).not.toBeInTheDocument();
    });
  });

  describe('the registered releases', () => {
    it('lists each release with its shortened digest and declared trust, and counts them', async () => {
      const { sdkEnrollments } = mockRaspSettingsSection({
        sdkEnrollments: [buildRaspSdkIntegration(), buildRaspSdkIntegration()],
      });

      await openSdk();

      const table = await screen.findByRole('table', {
        name: akMT('rasp.settings.sdk.tableCaption'),
      });

      const [first] = sdkEnrollments;

      expect(within(table).getByText(first.appId)).toBeInTheDocument();
      expect(within(table).getByText(`${first.releaseDigest.slice(0, 16)}…`)).toBeInTheDocument();

      expect(within(table).getAllByText(akMT('rasp.settings.sdk.trustDeclared'))).toHaveLength(2);

      expect(
        screen.getByText(akMT('rasp.settings.sdk.count', { count: sdkEnrollments.length }))
      ).toBeInTheDocument();
    });

    it('names a revoked release as the API does', async () => {
      mockRaspSettingsSection({
        sdkEnrollments: [buildRaspSdkIntegration({ releaseTrust: 'revoked' })],
      });

      await openSdk();

      expect(await screen.findByText('revoked')).toBeInTheDocument();
    });

    it('says when no release is registered yet', async () => {
      mockRaspSettingsSection({ sdkEnrollments: [] });

      await openSdk();

      expect(await screen.findByText(akMT('rasp.settings.sdk.emptyTitle'))).toBeInTheDocument();
    });

    it('holds a placeholder while the releases are read', async () => {
      mockRaspSettingsSection();
      server.use(http.get(RASP_SETTINGS_URLS.sdkEnrollments, () => delay('infinite')));

      await openSdk();

      expect(document.querySelector('[data-test-rasp-loading-state]')).toBeInTheDocument();
    });

    it('quotes a refused read, and reads again on retry', async () => {
      let reads = 0;

      mockRaspSettingsSection();

      server.use(
        http.get(RASP_SETTINGS_URLS.sdkEnrollments, () => {
          reads += 1;

          return raspRefusal(403, 'scope_missing', 'apps:read is required.');
        })
      );

      await openSdk();

      expect(await screen.findByText(/scope_missing apps:read is required\./)).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: akMT('retry') }));

      await waitFor(() => expect(reads).toBe(2));
    });
  });

  describe('the public bundle', () => {
    it('shows the bundle of the release chosen', async () => {
      const release = buildRaspSdkIntegration();
      const bundle = buildRaspSdkBundle({ appId: release.appId });

      mockRaspSettingsSection({ sdkEnrollments: [release], sdkBundle: bundle });

      await openSdk();

      await userEvent.click(
        await screen.findByRole('button', {
          name: akMT('rasp.settings.sdk.viewBundleOf', { app: release.appId }),
        })
      );

      expect(
        await screen.findByRole('heading', {
          name: akMT('rasp.settings.sdk.bundleTitle', { app: release.appId }),
        })
      ).toBeInTheDocument();

      await waitFor(() =>
        expect(document.querySelector('[data-test-rasp-sdk-bundle-json]')).toHaveTextContent(
          bundle.policyKeyId
        )
      );
    });

    it('says why a bundle is unavailable', async () => {
      const release = buildRaspSdkIntegration();

      mockRaspSettingsSection({ sdkEnrollments: [release] });

      server.use(
        http.get(RASP_SETTINGS_URLS.sdkBundle, () =>
          raspRefusal(404, 'enrollment_not_found', 'No such enrollment.')
        )
      );

      await openSdk();

      await userEvent.click(
        await screen.findByRole('button', {
          name: akMT('rasp.settings.sdk.viewBundleOf', { app: release.appId }),
        })
      );

      expect(
        await screen.findByText(
          akMT('rasp.settings.sdk.bundleUnavailable', {
            reason: 'enrollment_not_found — No such enrollment.',
          })
        )
      ).toBeInTheDocument();
    });
  });
});
