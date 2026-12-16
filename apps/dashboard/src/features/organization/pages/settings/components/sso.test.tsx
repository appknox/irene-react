import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, type ReactNode } from 'react';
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
  buildOrganizationSso,
  buildSamlIdpMetadata,
  buildSamlSpMetadata,
  buildSession,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { SsoSettingsPanel } from './sso-settings';
import { SsoToggle } from './sso-toggle';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** Opens a panel and waits for the router to draw it. */
const openToggle = async (panel: ReactNode) => {
  const rendered = renderPanel(panel);

  await waitFor(() => expect(markerFor('sso-toggle')).not.toBeNull());

  return rendered;
};

const renderPanel = (panel: ReactNode) =>
  renderAtAddress(
    <Fragment>
      {panel}

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

/**
 * Answers what the section reads, naming which kind of sign-on is set up.
 *
 * @param options.sso - The setting as it stands.
 * @param options.saml - Whether a SAML provider is set up.
 * @param options.oidc - Whether an OpenID Connect provider is set up.
 */
const withProviders = ({
  sso = buildOrganizationSso({ enabled: false }),
  saml = false,
  oidc = false,
} = {}) =>
  server.use(
    http.get(`*/${OrganizationEndpoints.sso('*')}`, () => HttpResponse.json(sso)),

    http.get(`*/${OrganizationEndpoints.samlIdpMetadata('*')}`, () =>
      saml
        ? HttpResponse.json(buildSamlIdpMetadata())
        : HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
    ),

    http.get(`*/${OrganizationEndpoints.samlSpMetadata()}`, () =>
      HttpResponse.json(buildSamlSpMetadata())
    ),

    http.get(`*/${OrganizationEndpoints.oidcProvider('*')}`, () =>
      oidc
        ? HttpResponse.json(buildOidcProvider())
        : HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
    )
  );

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession());

  organizationStore
    .getState()
    .select(buildOrganization({ id: 42 }), buildOrganizationMe({ is_owner: true }));
});

describe('which kind of sign-on the section opens on', () => {
  it('opens on SAML where neither is set up', async () => {
    withProviders();

    renderPanel(<SsoSettingsPanel />);

    expect(await screen.findByText(akMT('samlAuth'))).toBeInTheDocument();
    await waitFor(() => expect(markerFor('sso-saml-sp-title')).not.toBeNull());
  });

  it('opens on OpenID Connect where that is the one set up', async () => {
    withProviders({ oidc: true });

    renderPanel(<SsoSettingsPanel />);

    await waitFor(() => expect(markerFor('sso-oidc-provider')).not.toBeNull());
  });

  /* Only one may be set up at a time, so the other tab says what to do to move across. */
  it('shows the steps across instead of a second form', async () => {
    const user = userEvent.setup();

    withProviders({ saml: true });

    renderPanel(<SsoSettingsPanel />);

    await waitFor(() => expect(markerFor('sso-saml-idp-sha256')).not.toBeNull());

    await user.click(screen.getByText(akMT('oidc')));

    await waitFor(() => expect(markerFor('sso-steps')).not.toBeNull());

    expect(markerFor('sso-warning-banner')).not.toBeNull();
    expect(markerFor('sso-oidc-form')).toBeNull();
  });

  it('shows them the other way round where OpenID Connect is in the way', async () => {
    const user = userEvent.setup();

    withProviders({ oidc: true });

    renderPanel(<SsoSettingsPanel />);

    await waitFor(() => expect(markerFor('sso-oidc-provider')).not.toBeNull());

    await user.click(screen.getByText(akMT('samlAuth')));

    await waitFor(() => expect(markerFor('sso-steps')).not.toBeNull());

    expect(screen.getByText(akMT('ssoSettings.oidc.title'))).toBeInTheDocument();
  });

  /* There is nothing to switch on before a provider is set up. */
  it('offers the switch only once a provider is set up', async () => {
    withProviders({ saml: false });

    const { unmount } = renderPanel(<SsoSettingsPanel />);

    await waitFor(() => expect(markerFor('sso-saml-sp-title')).not.toBeNull());

    expect(markerFor('sso-toggle')).toBeNull();

    unmount();
    withProviders({ saml: true });

    renderPanel(<SsoSettingsPanel />);

    await waitFor(() => expect(markerFor('sso-toggle')).not.toBeNull());
  });

  it('stands in for itself while it reads what is set up', () => {
    withProviders();

    renderPanel(<SsoSettingsPanel />);

    expect(markerFor('sso-saml-sp-title')).toBeNull();
  });
});

describe('turning single sign-on on and off', () => {
  it('sends the setting whole when it is switched on', async () => {
    const user = userEvent.setup();

    let sent: Record<string, unknown> | null = null;

    server.use(
      http.put(`*/${OrganizationEndpoints.sso('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildOrganizationSso({ enabled: true, enforced: false }));
      })
    );

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: false, enforced: false })} />);

    await user.click(screen.getByRole('switch'));

    await waitFor(() => expect(sent).toMatchObject({ enabled: true, enforced: false }));
  });

  /* Enforcing it is only offered once sign-on is on: there is nothing to enforce otherwise. */
  it('offers enforcement only while sign-on is on', async () => {
    const { unmount } = await openToggle(
      <SsoToggle sso={buildOrganizationSso({ enabled: false, enforced: false })} />
    );

    expect(markerFor('sso-toggle-enforce')).toBeNull();

    unmount();

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: true, enforced: false })} />);

    expect(markerFor('sso-toggle-enforce')).not.toBeNull();
  });

  it('sends the setting whole when enforcement is ticked', async () => {
    const user = userEvent.setup();

    let sent: Record<string, unknown> | null = null;

    server.use(
      http.put(`*/${OrganizationEndpoints.sso('*')}`, async ({ request }) => {
        sent = (await request.json()) as Record<string, unknown>;

        return HttpResponse.json(buildOrganizationSso({ enabled: true, enforced: true }));
      })
    );

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: true, enforced: false })} />);

    await user.click(screen.getByRole('checkbox'));

    await waitFor(() => expect(sent).toMatchObject({ enabled: true, enforced: true }));
  });

  it('says what went wrong where the setting is refused', async () => {
    const user = userEvent.setup();

    server.use(
      http.put(`*/${OrganizationEndpoints.sso('*')}`, () =>
        HttpResponse.json({ message: 'Not allowed here' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: false, enforced: false })} />);

    await user.click(screen.getByRole('switch'));

    expect(await screen.findByText('Not allowed here')).toBeInTheDocument();
  });

  /* Nothing has been read, so there is no setting to send back whole. */
  it('says so where the setting has not been read', async () => {
    const user = userEvent.setup();

    await openToggle(<SsoToggle sso={undefined} />);

    await user.click(screen.getByRole('switch'));

    expect(await screen.findByText(akMT('ssoNotFound'))).toBeInTheDocument();
  });

  it('says sign-on was turned off when it is switched off', async () => {
    const user = userEvent.setup();

    server.use(
      http.put(`*/${OrganizationEndpoints.sso('*')}`, () =>
        HttpResponse.json(buildOrganizationSso({ enabled: false, enforced: false }))
      )
    );

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: true, enforced: false })} />);

    await user.click(screen.getByRole('switch'));

    expect(
      await screen.findByText(`${akMT('ssoAuthentication')} ${akMT('disabled')}`)
    ).toBeInTheDocument();
  });

  it('says enforcement was turned off when it is unticked', async () => {
    const user = userEvent.setup();

    server.use(
      http.put(`*/${OrganizationEndpoints.sso('*')}`, () =>
        HttpResponse.json(buildOrganizationSso({ enabled: true, enforced: false }))
      )
    );

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: true, enforced: true })} />);

    await user.click(screen.getByRole('checkbox'));

    expect(
      await screen.findByText(`${akMT('ssoEnforceTurned')} ${akMT('off')}`)
    ).toBeInTheDocument();
  });

  /* The endpoint said nothing about why, so the general apology stands in. */
  it('stands in a reason where the refusal carries none', async () => {
    const user = userEvent.setup();

    server.use(http.put(`*/${OrganizationEndpoints.sso('*')}`, () => HttpResponse.error()));

    await openToggle(<SsoToggle sso={buildOrganizationSso({ enabled: false, enforced: false })} />);

    await user.click(screen.getByRole('switch'));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
