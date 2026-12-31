import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspAppsSection } from '@tests/rasp/apps';
import { mockRaspMe } from '@tests/rasp/common';
import { mockRaspIntegrationsSection } from '@tests/rasp/integrations';
import { mockRaspSettingsSection } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';

import { buildRaspNavItems } from './nav-items';

const RASP_APPS = '/dashboard/rasp/apps';

describe('buildRaspNavItems', () => {
  it("lists the design's sections first, then those still without a replacement", () => {
    expect(buildRaspNavItems().map(({ label, icon, to }) => ({ label, icon, to }))).toEqual([
      {
        label: akMT('rasp.apps.title'),
        icon: 'material-symbols:inventory-2',
        to: '/dashboard/rasp/apps',
      },
      {
        label: akMT('rasp.threats.title'),
        icon: 'material-symbols:shield',
        to: '/dashboard/rasp/threats',
      },
      {
        label: akMT('rasp.policy.title'),
        icon: 'material-symbols:assignment',
        to: '/dashboard/rasp/policy',
      },
      {
        label: akMT('rasp.integrations.reports.title'),
        icon: 'material-symbols:description',
        to: '/dashboard/rasp/reports',
      },
      {
        label: akMT('rasp.integrations.title'),
        icon: 'material-symbols:integration-instructions',
        to: '/dashboard/rasp/integrations',
      },
      {
        label: akMT('rasp.settings.licensing.title'),
        icon: 'material-symbols:license-outline-rounded',
        to: '/dashboard/rasp/licensing',
      },
      {
        label: akMT('rasp.installs.title'),
        icon: 'material-symbols:mobile',
        to: '/dashboard/rasp/installs',
      },
      {
        label: akMT('rasp.approvals.title'),
        icon: 'material-symbols:beenhere',
        to: '/dashboard/rasp/approvals',
      },
      {
        label: akMT('rasp.assistant.title'),
        icon: 'material-symbols:auto-awesome',
        to: '/dashboard/rasp/assistant',
      },
      {
        label: akMT('rasp.settings.title'),
        icon: 'material-symbols:settings',
        to: '/dashboard/rasp/settings',
      },
    ]);
  });
});

describe('RaspLayout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
    mockRaspAppsSection();
  });

  it('renders RASP in its own layout, with its own navigation rather than the dashboard items', async () => {
    renderAtRoute(RASP_APPS);

    expect(await screen.findByRole('link', { name: akMT('rasp.apps.title') })).toBeInTheDocument();

    expect(document.querySelector('[data-test-rasp-layout]')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: akMT('allProjects') })).not.toBeInTheDocument();
  });

  it('renders no upload and no onboarding guides, neither belonging to RASP', async () => {
    renderAtRoute(RASP_APPS);

    await screen.findByRole('link', { name: akMT('rasp.apps.title') });

    expect(screen.queryByText(akMT('startNewScan'))).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('onboardingGuides') })
    ).not.toBeInTheDocument();
  });

  it('opens on the apps, RASP having no landing page', async () => {
    const { router } = await renderAtRoute('/dashboard/rasp');

    await screen.findByRole('link', { name: akMT('rasp.apps.title') });

    expect(router.state.location.pathname).toBe(RASP_APPS);
  });

  it('leaves itself out of the switcher, and leads back to the dashboard', async () => {
    renderAtRoute(RASP_APPS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('appSwitcher') }));

    await screen.findByText(akMT('switchTo'));

    expect(await screen.findByRole('link', { name: akMT('vapt') })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: akMT('rasp.title') })).not.toBeInTheDocument();
  });

  it('opens the page of the item picked, and marks it as the current one', async () => {
    mockRaspIntegrationsSection();

    const { router } = await renderAtRoute(RASP_APPS);
    const reports = akMT('rasp.integrations.reports.title');

    await userEvent.click(await screen.findByRole('link', { name: reports }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/rasp/reports'));

    expect(screen.getByRole('link', { name: reports })).toHaveAttribute('data-status', 'active');
  });

  it('keeps Apps marked on a page below it', async () => {
    await renderAtRoute('/dashboard/rasp/apps/protect');

    /* The page's trail links to Apps too, so the item is read from the navigation. */
    await waitFor(() =>
      expect(document.querySelector('[data-test-side-nav-item="rasp-apps"]')).toHaveAttribute(
        'data-status',
        'active'
      )
    );
  });

  describe('the "Protect an app" action', () => {
    it.each(['/dashboard/rasp/reports', '/dashboard/rasp/licensing', RASP_APPS])(
      'opens the protect flow from %s',
      async (path) => {
        mockRaspIntegrationsSection();
        mockRaspSettingsSection();

        const { router } = await renderAtRoute(path);

        await userEvent.click(await screen.findByRole('link', { name: akMT('rasp.protectAnApp') }));

        await waitFor(() =>
          expect(router.state.location.pathname).toBe('/dashboard/rasp/apps/protect')
        );
      }
    );

    it('is not offered to a member without enrollments:write', async () => {
      mockRaspMe({ scopes: ['apps:read'] });

      await renderAtRoute(RASP_APPS);
      await screen.findByRole('table');

      expect(
        screen.queryByRole('link', { name: akMT('rasp.protectAnApp') })
      ).not.toBeInTheDocument();
    });
  });

  it.each([
    ['/dashboard/rasp/integrations/reports', '/dashboard/rasp/reports'],
    ['/dashboard/rasp/settings/licensing', '/dashboard/rasp/licensing'],
  ])('leads the saved address %s to %s', async (saved, replacement) => {
    mockRaspIntegrationsSection();
    mockRaspSettingsSection();

    const { router } = await renderAtRoute(saved);

    await waitFor(() => expect(router.state.location.pathname).toBe(replacement));
  });

  describe('the /dashboard/rasp route guard', () => {
    it('sends an organization without features.rasp home, which hands it its one product', async () => {
      mockOrganizationFeatures({});

      const { router } = await renderAtRoute(RASP_APPS);

      expect(router.state.location.pathname).toBe('/dashboard/projects');
    });

    it('sends an organization without features.rasp to the home page when it has other products', async () => {
      mockOrganizationFeatures({ storeknox: true });

      const { router } = await renderAtRoute('/dashboard/rasp/threats');

      expect(router.state.location.pathname).toBe('/dashboard/home');
    });

    it('lets an organization with features.rasp through', async () => {
      const { router } = await renderAtRoute('/dashboard/rasp/policy');

      expect(router.state.location.pathname).toBe('/dashboard/rasp/policy');
    });
  });
});
