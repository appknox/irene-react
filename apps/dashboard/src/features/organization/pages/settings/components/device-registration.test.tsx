import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationRegisteredDevice,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { DeviceRegistrationPanel } from './device-registration';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** A page holding the rows it is given. */
const pageOf = (results: unknown[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

/** Answers the device endpoint with these devices. */
const withDevices = (devices: unknown[]) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.registeredDevices('*')}`, () =>
      HttpResponse.json(pageOf(devices))
    )
  );

/** Answers the device endpoint with a failure of this status. */
const withDeviceFailure = (status: number, detail = 'nope') =>
  server.use(
    http.get(`*/${OrganizationEndpoints.registeredDevices('*')}`, () =>
      HttpResponse.json({ detail }, { status })
    )
  );

/** Selects an organization that does or does not allow members to register devices. */
const selectOrganization = (isRegistrationEnabled: boolean) =>
  organizationStore
    .getState()
    .select(
      buildOrganization({ id: 42, cyod_registration_enabled: isRegistrationEnabled }),
      buildOrganizationMe({ is_owner: true })
    );

/** Opens the panel and waits for the section it draws. */
const openPanel = async () => {
  const rendered = renderAtAddress(
    <Fragment>
      <DeviceRegistrationPanel />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('org-device-registration')).not.toBeNull());

  return rendered;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  selectOrganization(true);
});

describe('whether members may register devices of their own', () => {
  it('describes the feature and leaves the list out while registration is off', async () => {
    selectOrganization(false);

    await openPanel();

    expect(markerFor('org-device-registration-description')).not.toBeNull();
    expect(markerFor('org-device-registration-table')).toBeNull();
    expect(markerFor('org-device-registration-loading')).toBeNull();
  });

  it('turns registration on and says it was saved', async () => {
    const user = userEvent.setup();

    selectOrganization(false);

    let sent: unknown = null;

    server.use(
      http.put(`*/${OrganizationEndpoints.detail('*')}`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(buildOrganization({ id: 42, cyod_registration_enabled: true }));
      })
    );

    await openPanel();

    await user.click(markerFor('org-device-registration-toggle') as HTMLElement);

    await waitFor(() => expect(sent).toEqual({ cyod_registration_enabled: true }));

    expect(await screen.findByText(akMT('cyod.registration.saved'))).toBeInTheDocument();
  });

  it('reports the reason the change was refused', async () => {
    const user = userEvent.setup();

    selectOrganization(false);

    server.use(
      http.put(`*/${OrganizationEndpoints.detail('*')}`, () =>
        HttpResponse.json({ detail: 'registration is managed elsewhere' }, { status: 400 })
      )
    );

    await openPanel();

    await user.click(markerFor('org-device-registration-toggle') as HTMLElement);

    expect(await screen.findByText('registration is managed elsewhere')).toBeInTheDocument();
  });
});

describe('the devices members have registered', () => {
  it('stands a skeleton in while the devices are read', async () => {
    server.use(
      http.get(`*/${OrganizationEndpoints.registeredDevices('*')}`, () => new Promise(() => {}))
    );

    await openPanel();

    expect(markerFor('org-device-registration-loading')).not.toBeNull();
  });

  it('points at the account settings where nothing is registered yet', async () => {
    withDevices([]);

    await openPanel();

    await waitFor(() => expect(markerFor('org-device-registration-empty')).not.toBeNull());

    expect(markerFor('org-device-registration-settings-link')).toHaveAttribute(
      'href',
      '/dashboard/settings/cyod-settings'
    );
  });

  it('says the device farm is not set up when the endpoint refuses with a 400', async () => {
    withDeviceFailure(400);

    await openPanel();

    await waitFor(() => expect(markerFor('org-device-registration-not-configured')).not.toBeNull());

    expect(screen.getByText(akMT('cyod.deviceRegistration.notConfigured'))).toBeInTheDocument();
  });

  it('reports any other reason the devices could not be read', async () => {
    withDeviceFailure(500, 'the device service is down');

    await openPanel();

    expect(await screen.findByText('the device service is down')).toBeInTheDocument();
  });

  it('lists a device by its name, when it was registered and whether it is online', async () => {
    withDevices([
      buildOrganizationRegisteredDevice({
        id: 1,
        name: 'Pixel 8',
        is_connected: true,
        created_on: '2025-03-04T10:00:00Z',
      }),
    ]);

    await openPanel();

    expect(await screen.findByText('Pixel 8')).toBeInTheDocument();
    expect(screen.getByText('4 March 2025')).toBeInTheDocument();

    expect(markerFor('org-device-status')).toHaveTextContent(
      akMT('cyod.deviceRegistration.online')
    );
  });

  it('falls back to the model of a device that carries no name', async () => {
    withDevices([buildOrganizationRegisteredDevice({ id: 2, name: null, model: 'SM-G991B' })]);

    await openPanel();

    expect(await screen.findByText('SM-G991B')).toBeInTheDocument();
  });

  it('writes a dash for a device with no registration date, and marks it offline', async () => {
    withDevices([
      buildOrganizationRegisteredDevice({ id: 4, created_on: null, is_connected: false }),
    ]);

    await openPanel();

    await waitFor(() => expect(markerFor('org-device-registered-on')).not.toBeNull());

    expect(markerFor('org-device-registered-on')).toHaveTextContent('-');

    expect(markerFor('org-device-status')).toHaveTextContent(
      akMT('cyod.deviceRegistration.offline')
    );
  });
});

describe('what a refusal with no reason reads as', () => {
  it('stands in a reason where the devices could not be read', async () => {
    server.use(
      http.get(`*/${OrganizationEndpoints.registeredDevices('*')}`, () => HttpResponse.error())
    );

    await openPanel();

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('stands in a reason where the change carries none', async () => {
    const user = userEvent.setup();

    selectOrganization(false);

    server.use(http.put(`*/${OrganizationEndpoints.detail('*')}`, () => HttpResponse.error()));

    await openPanel();

    await user.click(markerFor('org-device-registration-toggle') as HTMLElement);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
