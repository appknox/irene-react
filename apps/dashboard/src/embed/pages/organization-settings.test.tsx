import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SERVICE_ACCOUNT_TYPE,
  ServiceAccountEndpoints,
  type ApiServiceAccount,
} from '@irene/api/services/service-account';

import { queryClient } from '@irene/api';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { setHostNavigation } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';

import { NO_SCOPES } from '@/features/organization/pages/service-account/scopes';
import { buildSession } from '@tests/factories';
import { mockOrganizationFeatures, mockOrganizationMe } from '@tests/organization';
import { server } from '@tests/server';

import { EmbedProviders } from '../providers';
import { ScreenContext } from '../screen-context';
import { setHostDrawsTheWait } from '../screen-wait';
import { OrganizationSettings } from './organization-settings';

const ACCOUNT_ID = 9;

const SERVICE_ACCOUNT: ApiServiceAccount = {
  id: ACCOUNT_ID,
  name: 'CI uploads',
  description: 'Used by the build',
  access_key_id: 'AKIAEXAMPLE',
  expiry: null,
  is_expired: false,
  is_active: true,
  all_projects: true,
  service_account_type: SERVICE_ACCOUNT_TYPE.user,
  created_on: '2026-01-01T00:00:00Z',
  updated_on: '2026-01-02T00:00:00Z',
  created_by_user: null,
  updated_by_user: null,
  ...NO_SCOPES,
};

const LIST_ADDRESS = '/dashboard/organization/settings/service-account';
const DETAILS_ADDRESS = `${LIST_ADDRESS}/${ACCOUNT_ID}`;

/** How many times the endpoint behind one account was asked. */
let detailReads = 0;

/** What the host was asked to open, where it was asked at all. */
let askedToOpen: string[] = [];

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (pathname: string) => window.history.replaceState({}, '', pathname);

const renderScreen = () =>
  render(
    <EmbedProviders>
      <ScreenContext>
        <OrganizationSettings />
      </ScreenContext>
    </EmbedProviders>
  );

/** The one account the list holds, and the endpoint behind that account. */
const withOneAccount = () =>
  server.use(
    http.get(`*/${ServiceAccountEndpoints.list()}`, () =>
      HttpResponse.json({ count: 1, next: null, previous: null, results: [SERVICE_ACCOUNT] })
    ),

    http.get(`*/${ServiceAccountEndpoints.detail(ACCOUNT_ID)}`, () => {
      detailReads += 1;

      return HttpResponse.json(SERVICE_ACCOUNT);
    }),

    http.get(`*/${ServiceAccountEndpoints.projects(ACCOUNT_ID)}`, () =>
      HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
    )
  );

/** Opens the account the one row is about. */
const openTheAccount = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(
    await screen.findByRole('link', {
      name: `${akMT('viewDetails')} ${SERVICE_ACCOUNT.name}`,
    })
  );

beforeEach(() => {
  detailReads = 0;
  askedToOpen = [];

  queryClient.clear();
  clearStoredSession();
  storeSession(buildSession());

  mockOrganizationFeatures({ public_apis: true });
  mockOrganizationMe({ is_owner: true, is_admin: true });

  withOneAccount();
  hostIsAt(LIST_ADDRESS);

  /* The host mounts this screen with a placeholder of its own already up. */
  setHostDrawsTheWait(true);

  /* And with its own way of being asked to open an address, as a real host does. */
  setHostNavigation((address) => askedToOpen.push(address));
});

afterEach(() => {
  setHostDrawsTheWait(false);
  setHostNavigation(undefined);
  vi.restoreAllMocks();
});

describe('opening an account from the list', () => {
  /*
    The account's own screen is one the host serves from a route of its own. Handing
    the address back would have the host swap its template and put this screen up
    again from nothing, so it is drawn here instead and the address written to match.
  */
  it('draws the account without the host being asked to transition', async () => {
    const user = userEvent.setup();

    renderScreen();

    await openTheAccount(user);

    expect(await screen.findByText(akMT('serviceAccountModule.detailsTitle'))).toBeInTheDocument();

    expect(window.location.pathname).toBe(DETAILS_ADDRESS);
    expect(askedToOpen).toStrictEqual([]);
  });

  /* A page of its own, so Back returns to the list it was opened from. */
  it('pushes the address, rather than replacing the list it was opened from', async () => {
    const user = userEvent.setup();
    const push = vi.spyOn(window.history, 'pushState');

    renderScreen();

    await openTheAccount(user);

    await waitFor(() => expect(push).toHaveBeenCalledWith(expect.anything(), '', DETAILS_ADDRESS));
  });

  /* The row is the whole account, so the screen about it has nothing left to ask for. */
  it('draws it from what the list already read, asking the endpoint nothing', async () => {
    const user = userEvent.setup();

    renderScreen();

    await openTheAccount(user);

    await screen.findByText(akMT('serviceAccountModule.detailsTitle'));

    expect(detailReads).toBe(0);
  });

  /* Moving between the tabs is no page of its own, so Back still leaves the screen. */
  it('replaces the address when a tab beside it is opened', async () => {
    const user = userEvent.setup();
    const push = vi.spyOn(window.history, 'pushState');
    const replace = vi.spyOn(window.history, 'replaceState');

    renderScreen();

    await user.click(await screen.findByRole('tab', { name: new RegExp(akMT('integration')) }));

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        expect.anything(),
        '',
        '/dashboard/organization/settings/integrations'
      )
    );

    expect(push).not.toHaveBeenCalled();
  });
});
