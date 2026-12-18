import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';

import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { mockRaspMe } from '@tests/rasp/common';
import { mockRaspSettingsSection } from '@tests/rasp/settings';
import { renderAtRoute } from '@tests/render';

const tab = (name: string) => screen.getByRole('tab', { name });

describe('RaspSettingsLayout', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({ rasp: true });
    mockRaspMe();
    mockRaspSettingsSection();
  });

  it('heads every tab with the section title and subtitle, and no freshness', async () => {
    await renderAtRoute('/dashboard/rasp/settings/audit');

    expect(
      await screen.findByRole('heading', { level: 1, name: akMT('rasp.settings.title') })
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('rasp.settings.subtitle'))).toBeInTheDocument();
    expect(screen.queryByText(akMT('rasp.common.live'))).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('rasp.common.refreshNow') })
    ).not.toBeInTheDocument();
  });

  it('opens on SDK enrollment, with the four tabs in order', async () => {
    await renderAtRoute('/dashboard/rasp/settings');

    expect(
      await screen.findByRole('tablist', { name: akMT('rasp.settings.sections') })
    ).toBeInTheDocument();

    expect(screen.getAllByRole('tab').map((element) => element.textContent)).toEqual([
      akMT('rasp.settings.tabs.sdkEnrollment'),
      akMT('rasp.settings.tabs.licensing'),
      akMT('rasp.settings.tabs.audit'),
      akMT('rasp.settings.tabs.evaluations'),
    ]);

    expect(tab(akMT('rasp.settings.tabs.sdkEnrollment'))).toHaveAttribute('aria-selected', 'true');
  });

  it.each([
    ['licensing', 'rasp.settings.tabs.licensing'],
    ['audit', 'rasp.settings.tabs.audit'],
    ['evaluations', 'rasp.settings.tabs.evaluations'],
  ] as const)('moves to %s when the member picks its tab', async (path, label) => {
    const { router } = await renderAtRoute('/dashboard/rasp/settings');

    await userEvent.click(await screen.findByRole('tab', { name: akMT(label) }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/dashboard/rasp/settings/${path}`)
    );

    expect(tab(akMT(label))).toHaveAttribute('aria-selected', 'true');
  });
});
