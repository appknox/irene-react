import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOidcProvider,
  buildOrganization,
  buildOrganizationMe,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { SsoOidc } from './sso-oidc';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** Answers the provider endpoint, with or without a provider set up. */
const withProvider = (provider: ReturnType<typeof buildOidcProvider> | null) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.oidcProvider('*')}`, () =>
      provider === null
        ? HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
        : HttpResponse.json(provider)
    )
  );

/** Opens the section and waits for what Appknox publishes to be drawn. */
const openOidc = async ({ isSsoEnabled = false } = {}) => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      <SsoOidc isSsoEnabled={isSsoEnabled} />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('sso-oidc-sp')).not.toBeNull());

  return user;
};

/** Fills in what setting up a provider needs. */
const fillForm = async (
  user: ReturnType<typeof userEvent.setup>,
  discoveryUrl = 'https://idp.example.com/.well-known/openid-configuration'
) => {
  await user.type(markerFor('sso-oidc-client-id') as HTMLElement, 'client-1');
  await user.type(markerFor('sso-oidc-client-secret') as HTMLElement, 'secret-1');
  await user.type(markerFor('sso-oidc-discovery-url') as HTMLElement, discoveryUrl);
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));

  withProvider(null);
});

describe('what the provider has to be told about Appknox', () => {
  it('writes the address accounts are sent back to', async () => {
    await openOidc();

    expect(markerFor('sso-oidc-redirect-url')).toHaveTextContent(
      `${window.location.origin}/sso/oidc/redirect`
    );
  });
});

describe('setting up an OpenID Connect provider', () => {
  it('asks for the details of a provider while none is set up', async () => {
    await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-form')).not.toBeNull());

    expect(markerFor('sso-oidc-provider')).toBeNull();
  });

  it('refuses details that are not filled in', async () => {
    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-create')).not.toBeNull());

    await user.click(markerFor('sso-oidc-create') as HTMLElement);

    expect(await screen.findAllByText(akMT('pleaseEnterAllDetails'))).toHaveLength(3);
  });

  it('refuses a discovery address that is not a URL', async () => {
    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-create')).not.toBeNull());

    await fillForm(user, 'not-a-url');

    await user.click(markerFor('sso-oidc-create') as HTMLElement);

    expect(await screen.findByText(akMT('enterValidURL'))).toBeInTheDocument();
  });

  it('clears what was typed on the control that resets the form', async () => {
    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-create')).not.toBeNull());

    await fillForm(user);

    await user.click(markerFor('sso-oidc-reset') as HTMLElement);

    await waitFor(() => expect(markerFor('sso-oidc-client-id')).toHaveValue(''));
  });

  it('sends the details and reports the provider it set up', async () => {
    let sent: unknown = null;

    server.use(
      http.post(`*/${OrganizationEndpoints.oidcProvider('*')}`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(buildOidcProvider());
      })
    );

    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-create')).not.toBeNull());

    await fillForm(user);

    await user.click(markerFor('sso-oidc-create') as HTMLElement);

    expect(await screen.findByText(akMT('ssoSettings.oidc.successMessage'))).toBeInTheDocument();

    expect(sent).toEqual({
      client_id: 'client-1',
      client_secret: 'secret-1',
      discovery_url: 'https://idp.example.com/.well-known/openid-configuration',
    });
  });

  it('reports the reason the provider was refused', async () => {
    server.use(
      http.post(`*/${OrganizationEndpoints.oidcProvider('*')}`, () =>
        HttpResponse.json({ detail: 'the discovery document could not be read' }, { status: 400 })
      )
    );

    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-create')).not.toBeNull());

    await fillForm(user);

    await user.click(markerFor('sso-oidc-create') as HTMLElement);

    expect(await screen.findByText('the discovery document could not be read')).toBeInTheDocument();
  });
});

describe('the provider already set up', () => {
  it('reads it back in place of the form', async () => {
    withProvider(buildOidcProvider({ discovery_url: 'https://idp.example.com/config' }));

    await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-provider')).not.toBeNull());

    expect(markerFor('sso-oidc-provider-discovery-url')).toHaveTextContent(
      'https://idp.example.com/config'
    );

    expect(markerFor('sso-oidc-form')).toBeNull();
  });

  it('offers no way to remove it while sign-on is on', async () => {
    withProvider(buildOidcProvider());

    await openOidc({ isSsoEnabled: true });

    await waitFor(() => expect(markerFor('sso-oidc-provider')).not.toBeNull());

    expect(markerFor('sso-oidc-delete')).toBeNull();
  });
});

describe('removing the provider', () => {
  /** Opens the question asked before the provider is removed. */
  const askToDelete = async () => {
    withProvider(buildOidcProvider());

    const user = await openOidc();

    await waitFor(() => expect(markerFor('sso-oidc-delete')).not.toBeNull());

    await user.click(markerFor('sso-oidc-delete') as HTMLElement);

    await waitFor(() => expect(markerFor('sso-oidc-delete-question')).not.toBeNull());

    return user;
  };

  it('reports the provider it removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.oidcProvider('*')}`, () =>
        HttpResponse.json({}, { status: 204 })
      )
    );

    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('delete') }));

    expect(await screen.findByText(akMT('removedSSOSuccessfully'))).toBeInTheDocument();
  });

  it('reports the reason the provider could not be removed', async () => {
    server.use(
      http.delete(`*/${OrganizationEndpoints.oidcProvider('*')}`, () =>
        HttpResponse.json({ detail: 'sign-on is enforced' }, { status: 400 })
      )
    );

    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('delete') }));

    expect(await screen.findByText('sign-on is enforced')).toBeInTheDocument();
  });

  it('steps back from the question', async () => {
    const user = await askToDelete();

    await user.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(markerFor('sso-oidc-delete-question')).toBeNull());
  });
});
