import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';

import {
  buildRaspAppKey,
  buildRaspAppOverview,
  buildRaspListedAppRow,
  buildRaspMe,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { FAKE_KEY, mockRaspAppSettings, RASP_APP_SETTINGS_URLS } from '@tests/rasp/app-settings';
import { mockRaspAppsSection } from '@tests/rasp/apps';
import { mockRaspMe, raspRefusal } from '@tests/rasp/common';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const APP_ID = 'com.example.wallet';

const wrapper = () => screen.getByRole('radio', { name: akMT('rasp.apps.settings.via.wrapper') });
const sdk = () => screen.getByRole('radio', { name: akMT('rasp.apps.settings.via.sdk') });

const sendEvents = () =>
  screen.getByRole('switch', { name: akMT('rasp.apps.settings.telemetry.sendEvents') });

const sampleVpn = () =>
  screen.getByRole('switch', { name: akMT('rasp.apps.settings.telemetry.sampleVpn') });

const keyName = () =>
  screen.getByRole('textbox', { name: akMT('rasp.apps.settings.keys.nameLabel') });

const createKey = () =>
  userEvent.click(screen.getByRole('button', { name: akMT('rasp.apps.settings.keys.create') }));

/** Answers what the page around the tab reads: an app its builds say is `path`. */
const mockApp = (path: ApiRaspAppOverviewRow['app']['path'] = 'wrapped') =>
  mockRaspAppsSection({
    apps: [buildRaspListedAppRow({ appId: APP_ID })],
    appOverview: buildRaspAppOverview({
      app: { appId: APP_ID, platform: 'android', createdAt: null, path },
    }),
  });

/** Opens the tab and waits until its settings and keys are read. */
const open = async () => {
  await renderAtRoute(`/dashboard/rasp/apps/${APP_ID}/settings`);
  await screen.findByRole('switch', { name: akMT('rasp.apps.settings.telemetry.sendEvents') });

  await waitFor(() =>
    expect(screen.queryByText(akMT('rasp.apps.settings.keys.loading'))).not.toBeInTheDocument()
  );
};

beforeEach(() => {
  storeSession(buildSession());
  mockOrganizationFeatures({ rasp: true });
  mockRaspMe();
  mockApp();
});

describe('RaspAppSettings', () => {
  it('shows how the app is protected by its builds until someone chooses', async () => {
    mockRaspAppSettings();

    await open();

    await waitFor(() => expect(wrapper()).toBeChecked());
    expect(sdk()).not.toBeChecked();
    expect(sendEvents()).toBeChecked();
    expect(sampleVpn()).not.toBeChecked();
  });

  it('chooses neither way for an app without a build', async () => {
    mockApp('unknown');
    mockRaspAppSettings();

    await open();

    expect(wrapper()).not.toBeChecked();
    expect(sdk()).not.toBeChecked();
  });

  it('switches to the SDK at once and says what comes next', async () => {
    const writes = mockRaspAppSettings();

    await open();
    await userEvent.click(sdk());

    expect(await screen.findByText(akMT('rasp.apps.settings.via.toSdk'))).toBeInTheDocument();
    expect(sdk()).toBeChecked();
    expect(writes).toEqual([['PATCH', { protectedVia: 'sdk' }]]);
  });

  it('saves a switch as it is moved, and sends nothing else', async () => {
    const writes = mockRaspAppSettings();

    await open();
    await userEvent.click(sampleVpn());

    expect(await screen.findByText(akMT('rasp.apps.settings.saved'))).toBeInTheDocument();
    await waitFor(() => expect(sampleVpn()).toBeChecked());
    expect(writes).toEqual([['PATCH', { sampleVpn: true }]]);
  });

  it('leaves sampling alone while no detection is kept', async () => {
    mockRaspAppSettings({ settings: { sendEvents: false } });

    await open();
    await waitFor(() => expect(sendEvents()).toBeEnabled());

    expect(sampleVpn()).toBeDisabled();
  });

  it('puts a refused switch back and says why', async () => {
    mockRaspAppSettings();

    server.use(
      http.patch(RASP_APP_SETTINGS_URLS.settings, () => raspRefusal(403, 'scope_missing'))
    );

    await open();
    await userEvent.click(sendEvents());

    expect(await screen.findByText('scope_missing')).toBeInTheDocument();
    await waitFor(() => expect(sendEvents()).toBeChecked());
  });

  it('says what failed and reads again, and leaves the keys usable', async () => {
    mockRaspAppSettings({ keys: [buildRaspAppKey({ name: 'Release' })] });

    server.use(
      http.get(RASP_APP_SETTINGS_URLS.settings, () => raspRefusal(403, 'scope_missing'), {
        once: true,
      })
    );

    await renderAtRoute(`/dashboard/rasp/apps/${APP_ID}/settings`);

    const alert = await screen.findByRole('alert');

    expect(await screen.findByText('Release')).toBeInTheDocument();
    await userEvent.click(within(alert).getByRole('button'));

    expect(
      await screen.findByRole('switch', { name: akMT('rasp.apps.settings.telemetry.sendEvents') })
    ).toBeInTheDocument();
  });

  it('shows a member who may not change it everything, and no way to', async () => {
    mockRaspMe({
      scopes: buildRaspMe().scopes.filter((scope) => scope !== 'enrollments:write'),
    });

    mockRaspAppSettings({ keys: [buildRaspAppKey({ name: 'Release' })] });

    await open();

    expect(screen.getByText('Release')).toBeInTheDocument();
    expect(sdk()).toBeDisabled();
    expect(sendEvents()).toBeDisabled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    expect(screen.queryByRole('button', { name: /^Revoke/, hidden: true })).not.toBeInTheDocument();
  });
});

describe('the API keys', () => {
  it('says when there are none', async () => {
    mockRaspAppSettings();

    await open();

    expect(screen.getByText(akMT('rasp.apps.settings.keys.empty'))).toBeInTheDocument();
  });

  it('lists each by its start, with who made it and whether it was used', async () => {
    const key = buildRaspAppKey();

    mockRaspAppSettings({ keys: [key] });

    await open();

    const row = screen.getByRole('row', { name: new RegExp(key.name) });

    expect(row).toHaveTextContent(key.start);
    expect(row).toHaveTextContent(key.createdBy);
    expect(row).toHaveTextContent(akMT('rasp.apps.settings.keys.never'));
  });

  it('asks for a name, until one is typed', async () => {
    const writes = mockRaspAppSettings();

    await open();
    await userEvent.type(keyName(), '   ');
    await createKey();

    const needed = akMT('rasp.apps.settings.keys.nameNeeded');

    expect(screen.getByText(needed)).toBeInTheDocument();
    expect(writes).toEqual([]);

    await userEvent.type(keyName(), 'CI');

    expect(screen.queryByText(needed)).not.toBeInTheDocument();
  });

  it('shows a new key once, in a panel only its button closes', async () => {
    const writes = mockRaspAppSettings();

    await open();
    await userEvent.type(keyName(), ' CI ');
    await createKey();

    const panel = await screen.findByRole('dialog');

    expect(panel).toHaveTextContent(FAKE_KEY);
    expect(writes).toEqual([['POST', { name: 'CI' }]]);

    await userEvent.keyboard('{Escape}');
    expect(panel).toBeInTheDocument();

    await userEvent.click(
      within(panel).getByRole('button', { name: akMT('rasp.apps.settings.keys.done') })
    );

    await waitFor(() => expect(screen.queryByText(FAKE_KEY)).not.toBeInTheDocument());
    expect(await screen.findByRole('cell', { name: 'CI' })).toBeInTheDocument();
    expect(keyName()).toHaveValue('');
  });

  it('revokes a key only after asking', async () => {
    const key = buildRaspAppKey();
    const writes = mockRaspAppSettings({ keys: [key] });

    await open();

    const revoke = await screen.findByRole('button', {
      name: akMT('rasp.apps.settings.keys.revokeNamed', { name: key.name }),
    });

    await userEvent.click(revoke);
    await userEvent.click(await screen.findByRole('button', { name: akMT('cancel') }));
    expect(writes).toEqual([]);

    await userEvent.click(revoke);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('rasp.apps.settings.keys.revoke') })
    );

    expect(await screen.findByText(akMT('rasp.apps.settings.keys.empty'))).toBeInTheDocument();
    expect(writes).toEqual([['DELETE', key.id]]);
  });
});
