import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';

import { buildRaspNavItems } from './nav-items';

const RASP_APPS = '/dashboard/rasp/apps';

/** Every RASP section, in the order the navigation lists it. */
const SECTIONS = [
  'apps',
  'threats',
  'installs',
  'policy',
  'approvals',
  'integrations',
  'assistant',
  'settings',
] as const;

describe('buildRaspNavItems', () => {
  it('lists the eight RASP sections, in order, each with its own icon', () => {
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
        label: akMT('rasp.installs.title'),
        icon: 'material-symbols:mobile',
        to: '/dashboard/rasp/installs',
      },
      {
        label: akMT('rasp.policy.title'),
        icon: 'material-symbols:assignment',
        to: '/dashboard/rasp/policy',
      },
      {
        label: akMT('rasp.approvals.title'),
        icon: 'material-symbols:beenhere',
        to: '/dashboard/rasp/approvals',
      },
      {
        label: akMT('rasp.integrations.title'),
        icon: 'material-symbols:integration-instructions',
        to: '/dashboard/rasp/integrations',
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

  it.each(SECTIONS)(
    'renders the %s section with its title, subtitle and a line saying the screen comes next',
    async (section) => {
      await renderAtRoute(`/dashboard/rasp/${section}`);

      expect(
        await screen.findByRole('heading', { name: akMT(`rasp.${section}.title`) })
      ).toBeInTheDocument();

      expect(screen.getByText(akMT(`rasp.${section}.subtitle`))).toBeInTheDocument();
      expect(screen.getByText(akMT('rasp.screenComesNext'))).toBeInTheDocument();
    }
  );

  it('leaves itself out of the switcher, and leads back to the dashboard', async () => {
    renderAtRoute(RASP_APPS);

    await userEvent.click(await screen.findByRole('button', { name: akMT('appSwitcher') }));

    await screen.findByText(akMT('switchTo'));

    expect(await screen.findByRole('link', { name: akMT('vapt') })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: akMT('rasp.title') })).not.toBeInTheDocument();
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
