import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { organizationStore } from '@irene/api/stores/organization';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import { getMarketplaceIntegrations } from '@/features/marketplace/items';
import { buildOrganization, buildOrganizationMe } from '@tests/factories';
import { renderWithProviders } from '@tests/render';

import { Marketplace } from '.';

const INTEGRATION_SETTINGS = '/dashboard/organization/settings/integrations';

/** The first card that opens the organization's integration settings. */
const firstIntegration = () =>
  getMarketplaceIntegrations().filter((item) => item.kind === 'integration')[0];

const card = (id: string) => {
  const element = document.querySelector<HTMLElement>(`[data-test-marketplace-card="${id}"]`);

  if (!element) {
    throw new Error(`No marketplace card ${id}`);
  }

  return element;
};

describe('the embedded marketplace screen, linking out of itself', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/dashboard/marketplace');

    organizationStore
      .getState()
      .select(buildOrganization(), buildOrganizationMe({ is_admin: true }));
  });

  afterEach(() => {
    setHostNavigation(undefined);
    vi.restoreAllMocks();
  });

  it('asks the host to open the integration settings, which it serves itself', async () => {
    const openInHost = vi.fn();

    setHostNavigation(openInHost);

    const user = userEvent.setup();

    renderWithProviders(<Marketplace />);

    await screen.findByRole('heading', { level: 1, name: akMT('marketplace') });

    const link = card(firstIntegration().id);

    expect(link).toHaveAttribute('href', INTEGRATION_SETTINGS);

    await user.click(link);

    await waitFor(() => expect(openInHost).toHaveBeenCalledWith(INTEGRATION_SETTINGS));
  });

  it('leaves the screen on the marketplace, which the host transitions away from', async () => {
    setHostNavigation(vi.fn());

    const user = userEvent.setup();

    renderWithProviders(<Marketplace />);

    await screen.findByRole('heading', { level: 1, name: akMT('marketplace') });

    await user.click(card(firstIntegration().id));

    expect(window.location.pathname).toBe('/dashboard/marketplace');
  });
});
