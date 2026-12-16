import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { UserEndpoints, type ApiUserMfaMethod } from '@irene/api/services/user';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkToaster } from '@irene/ui/ak-toaster';

import {
  buildOrganization,
  buildOrganizationMe,
  buildSession,
  buildUserResponse,
} from '@tests/factories';

import { renderAtAddress } from '@tests/render';
import { server } from '@tests/server';

import { OrganizationMfaPanel } from './organization-mfa';

const SETTINGS_ADDRESS = '/dashboard/organization/settings';

const SIGNED_IN_USER_ID = 3;

const markerFor = (name: string) => document.querySelector(`[data-test-${name}]`);

/** Answers the signed-in account, carrying the second factor it is given. */
const withOwnMfa = (mfaMethod: ApiUserMfaMethod) =>
  server.use(
    http.get(`*/${UserEndpoints.detail(SIGNED_IN_USER_ID)}`, () =>
      HttpResponse.json(buildUserResponse({ id: SIGNED_IN_USER_ID, mfa_method: mfaMethod }))
    )
  );

/** Selects an organization that does or does not mandate a second factor. */
const selectOrganization = (isMandatory: boolean) =>
  organizationStore
    .getState()
    .select(
      buildOrganization({ id: 42, mandatory_mfa: isMandatory }),
      buildOrganizationMe({ is_owner: true })
    );

/** Opens the panel and waits for the section it draws. */
const openPanel = async () => {
  const user = userEvent.setup();

  renderAtAddress(
    <Fragment>
      <OrganizationMfaPanel />

      <AkToaster />
    </Fragment>,
    SETTINGS_ADDRESS
  );

  await waitFor(() => expect(markerFor('org-mfa')).not.toBeNull());

  return user;
};

beforeEach(() => {
  clearStoredSession();
  storeSession(buildSession({ userId: SIGNED_IN_USER_ID }));

  selectOrganization(false);

  withOwnMfa(ENUMS.MFA_METHOD.TOTP);
});

describe('whether every account must carry a second factor', () => {
  it('holds the switch and points at the account settings while the asker has none', async () => {
    withOwnMfa(0);

    await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-requirement')).not.toBeNull());

    expect(markerFor('org-mfa-toggle')).toBeDisabled();

    expect(markerFor('org-mfa-account-link')).toHaveAttribute(
      'href',
      '/dashboard/settings/security'
    );
  });

  it('offers the switch to an asker carrying an authenticator app', async () => {
    withOwnMfa(ENUMS.MFA_METHOD.TOTP);

    await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-toggle')).toBeEnabled());

    expect(markerFor('org-mfa-requirement')).toBeNull();
  });

  it('offers the switch to an asker carrying a one-time code', async () => {
    withOwnMfa(ENUMS.MFA_METHOD.HOTP);

    await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-toggle')).toBeEnabled());
  });

  it('sends the mandate and reports it was changed', async () => {
    let sent: unknown = null;

    server.use(
      http.put(`*/${OrganizationEndpoints.detail('*')}`, async ({ request }) => {
        sent = await request.json();

        return HttpResponse.json(buildOrganization({ id: 42, mandatory_mfa: true }));
      })
    );

    const user = await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-toggle')).toBeEnabled());

    await user.click(markerFor('org-mfa-toggle') as HTMLElement);

    await waitFor(() => expect(sent).toEqual({ mandatory_mfa: true }));

    expect(await screen.findByText(akMT('changedMandatoryMFA'))).toBeInTheDocument();
  });

  it('reports the reason the mandate was refused', async () => {
    server.use(
      http.put(`*/${OrganizationEndpoints.detail('*')}`, () =>
        HttpResponse.json({ detail: 'the plan does not carry it' }, { status: 400 })
      )
    );

    const user = await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-toggle')).toBeEnabled());

    await user.click(markerFor('org-mfa-toggle') as HTMLElement);

    expect(await screen.findByText('the plan does not carry it')).toBeInTheDocument();
  });

  /* The endpoint said nothing about why, so the general apology stands in. */
  it('stands in a reason where the refusal carries none', async () => {
    server.use(http.put(`*/${OrganizationEndpoints.detail('*')}`, () => HttpResponse.error()));

    const user = await openPanel();

    await waitFor(() => expect(markerFor('org-mfa-toggle')).toBeEnabled());

    await user.click(markerFor('org-mfa-toggle') as HTMLElement);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
