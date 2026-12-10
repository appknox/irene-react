import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { FileEndpoints } from '@irene/api/services/file';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { PrivacyEndpoints } from '@irene/api/services/privacy';
import { ProjectEndpoints } from '@irene/api/services/project';

import {
  buildGeoSettings,
  buildPiiSettings,
  buildPrivacyProject,
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures, mockOrganizationMe } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const PRIVACY_MODULE = '/dashboard/privacy-module';

const PII_SETTINGS_ID = 9;

const piiSettings = buildPiiSettings({
  id: PII_SETTINGS_ID,
  mask_pii: true,
  custom_regex: ['AK-\\d+'],

  pii_settings: [
    { value: true, settings_parameter: 'pii_email_address' },
    { value: false, settings_parameter: 'pii_aadhaar' },
  ],
});

const openSettings = async () => {
  await renderAtRoute(PRIVACY_MODULE);

  await userEvent.click(
    await screen.findByRole('button', { name: String(akMT('privacyModule.settings')) })
  );
};

describe('privacy pii settings', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true }, { pii: true });
    mockOrganizationMe({ is_owner: true });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,

          results: [
            buildPrivacyProject({
              id: 7,
              project: 11,
              latest_file: 22,
              latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
            }),
          ],
        })
      ),

      http.get(buildAPITestURL(ProjectEndpoints.detail(11)), () =>
        HttpResponse.json(buildPrivacyRowProject({ id: 11 }))
      ),

      http.get(buildAPITestURL(FileEndpoints.detail(22)), () =>
        HttpResponse.json(buildPrivacyRowFile({ id: 22 }))
      ),

      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false })
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.piiSettings()), () =>
        HttpResponse.json(piiSettings)
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.geoSettings()), () =>
        HttpResponse.json(buildGeoSettings({ id: 3 }))
      )
    );
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('opens on personal data where the organization has it', async () => {
    await openSettings();

    expect(
      await screen.findByText(akMT('privacyModule.piiVisibility'))
    ).toBeInTheDocument();
  });

  it('shows the patterns the organization already looks for', async () => {
    await openSettings();

    expect(await screen.findByText('AK-\\d+')).toBeInTheDocument();
  });

  it('reads a masked setting as personal data being hidden', async () => {
    await openSettings();

    expect(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    ).not.toBeChecked();
  });

  it('sends the mask the visibility toggle sets', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.click(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ mask_pii: false }));
  });

  it('sends a pattern that was typed in', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.type(
      await screen.findByRole('textbox', { name: String(akMT('privacyModule.addPiiPattern')) }),
      'PAN123'
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('add') }));

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith({ pii_custom_regex: ['AK-\\d+', 'PAN123'] })
    );
  });

  it('refuses a pattern the organization already looks for', async () => {
    await openSettings();

    await userEvent.type(
      await screen.findByRole('textbox', { name: String(akMT('privacyModule.addPiiPattern')) }),
      'AK-\\d+'
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('add') }));

    expect(
      await screen.findByText(akMT('privacyModule.patternAlreadyExists'))
    ).toBeInTheDocument();
  });

  it('ignores an empty pattern', async () => {
    await openSettings();

    await userEvent.click(await screen.findByRole('button', { name: akMT('add') }));

    expect(screen.getByRole('button', { name: akMT('save') })).toBeDisabled();
  });

  it('sends the patterns left after one is removed', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }));

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ pii_custom_regex: [] }));
  });

  it('sends the data type a reader ticked', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    const checkboxes = await screen.findAllByRole('checkbox');

    await userEvent.click(checkboxes[1] as HTMLElement);

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ pii_aadhaar: true }));
  });

  it('waits while the change is being saved', async () => {
    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), async () => {
        await delay(200);

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.click(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: akMT('save') })).toHaveAttribute('aria-busy', 'true')
    );

    expect(screen.getByRole('button', { name: akMT('cancel') })).toBeDisabled();
  });

  it('says so when the save fails', async () => {
    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.piiSetting(PII_SETTINGS_ID)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    await openSettings();

    await userEvent.click(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('drops a typed pattern when the change is cancelled', async () => {
    await openSettings();

    const input = await screen.findByRole('textbox', {
      name: String(akMT('privacyModule.addPiiPattern')),
    });

    await userEvent.type(input, 'PAN');

    await userEvent.click(screen.getByRole('button', { name: akMT('add') }));

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByText('PAN')).not.toBeInTheDocument());
  });

  it('closes the panel when there is nothing to cancel', async () => {
    await openSettings();

    await userEvent.click(await screen.findByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-settings-drawer]')).toBeNull()
    );
  });

  it('moves between tabs freely while nothing is pending', async () => {
    await openSettings();

    await userEvent.click(
      await screen.findByRole('tab', { name: String(akMT('privacyModule.serverLocation')) })
    );

    expect(
      await screen.findByText(akMT('privacyModule.defaultHighRisk'))
    ).toBeInTheDocument();
  });

  it('names the tab a pending server-location change belongs to', async () => {
    await openSettings();

    await userEvent.click(
      await screen.findByRole('tab', { name: String(akMT('privacyModule.serverLocation')) })
    );

    await userEvent.click(await screen.findByRole('checkbox'));

    await userEvent.click(
      screen.getByRole('tab', { name: String(akMT('privacyModule.pii')) })
    );

    const confirmation = await waitFor(() => {
      const panel = document.querySelector('[data-test-privacy-settings-confirmation]');

      expect(panel).not.toBeNull();

      return panel as HTMLElement;
    });

    expect(confirmation).toHaveTextContent(String(akMT('privacyModule.serverLocation')));
  });

  it('stays on the tab when a pending change is objected to and kept', async () => {
    await openSettings();

    await userEvent.click(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    );

    await userEvent.click(
      screen.getByRole('tab', { name: String(akMT('privacyModule.serverLocation')) })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('noGoBack') }));

    expect(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    ).toBeChecked();
  });

  it('drops the change when the reader confirms the move', async () => {
    await openSettings();

    await userEvent.click(
      await screen.findByRole('switch', { name: String(akMT('privacyModule.piiVisibility')) })
    );

    await userEvent.click(
      screen.getByRole('tab', { name: String(akMT('privacyModule.serverLocation')) })
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('yesContinue') }));

    expect(
      await screen.findByText(akMT('privacyModule.defaultHighRisk'))
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: akMT('save') })).toBeDisabled();
  });
});

describe('privacy country search', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true });
    mockOrganizationMe({ is_owner: true });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
        HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
      ),

      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: false, knoxiq: false, ai_dast: false })
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.geoSettings()), () =>
        HttpResponse.json(buildGeoSettings({ id: 3, custom_countries: [] }))
      ),

      http.get('*/world.json', () =>
        HttpResponse.json({
          features: [
            { properties: { name: 'BR', countryName: 'Brazil' } },
            { properties: { name: 'IN', countryName: 'India' } },
          ],
        })
      )
    );
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('shows nothing until a name is typed', async () => {
    await openSettings();

    await screen.findByRole('combobox', {
      name: String(akMT('privacyModule.searchCountries')),
    });

    expect(document.querySelector('[data-test-privacy-country-options]')).toBeNull();
  });

  it('adds the country a reader picks out of the matches', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.geoSetting(3)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.type(
      await screen.findByRole('combobox', {
        name: String(akMT('privacyModule.searchCountries')),
      }),
      'brazi'
    );

    const options = await screen.findByRole('list');

    await userEvent.click(within(options).getByRole('button', { name: 'Brazil' }));

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ geo_custom_countries: ['BR'] }));
  });
});
