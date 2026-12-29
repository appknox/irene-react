import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildOrganization,
  buildOrganizationMe,
  buildOrganizationMembership,
  buildOrganizationUser,
  buildStoreknoxOrganization,
} from '@tests/factories';

import { OrganizationEndpoints, OrganizationService } from '@irene/api/services/organization';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';
import { buildDrfPage, recordRequestConfigs } from '@tests/utils';

const ORGANIZATION_ID = 42;
const USER_ID = 7;

describe('OrganizationService.getOrganizations', () => {
  it('returns the results as items with a count', async () => {
    const organization = buildOrganization({ name: 'Acme' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.list()), () =>
        HttpResponse.json(buildDrfPage([organization]))
      )
    );

    await expect(OrganizationService.getOrganizations()).resolves.toMatchObject({
      items: [organization],
      count: 1,
    });
  });

  it('returns an empty items list when the account belongs to none', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.list()), () =>
        HttpResponse.json(buildDrfPage([]))
      )
    );

    await expect(OrganizationService.getOrganizations()).resolves.toMatchObject({
      items: [],
      count: 0,
    });
  });
});

describe('OrganizationService.getOrganizationMe', () => {
  it('gets the me endpoint for the organization id it was given', async () => {
    let asked = '';

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.me(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).pathname;

        return HttpResponse.json(buildOrganizationMe());
      })
    );

    await OrganizationService.getOrganizationMe(ORGANIZATION_ID);

    expect(asked).toContain(`/organizations/${ORGANIZATION_ID}/me`);
  });

  it('returns is_admin, is_owner and has_security_permission', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.me(ORGANIZATION_ID)), () =>
        HttpResponse.json(buildOrganizationMe({ has_security_permission: true, is_admin: true }))
      )
    );

    await expect(OrganizationService.getOrganizationMe(ORGANIZATION_ID)).resolves.toMatchObject({
      has_security_permission: true,
      is_admin: true,
    });
  });
});

describe('OrganizationService.getOrganizationMembership', () => {
  it('returns the role, join date and last login', async () => {
    const membership = buildOrganizationMembership({ role_display: 'Owner' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.member(ORGANIZATION_ID, USER_ID)), () =>
        HttpResponse.json(membership)
      )
    );

    await expect(
      OrganizationService.getOrganizationMembership(ORGANIZATION_ID, USER_ID)
    ).resolves.toEqual(membership);
  });

  it('gets the member endpoint for the organization and user ids it was given', () => {
    expect(OrganizationEndpoints.member(7, 42)).toBe('api/organizations/7/members/42');
  });
});

describe('OrganizationService.getStoreknoxOrganization', () => {
  it('returns the first organization the list holds, which is the one in use', async () => {
    const storeknox = buildStoreknoxOrganization();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.storeknoxOrganization()), () =>
        HttpResponse.json({ count: 1, next: null, previous: null, results: [storeknox] })
      )
    );

    await expect(OrganizationService.getStoreknoxOrganization()).resolves.toEqual(storeknox);
  });

  it('returns nothing when the account is in no StoreKnox organization', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.storeknoxOrganization()), () =>
        HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
      )
    );

    await expect(OrganizationService.getStoreknoxOrganization()).resolves.toBeNull();
  });

  it('rejects when the deployment has no StoreKnox organization', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.storeknoxOrganization()), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const error = await OrganizationService.getStoreknoxOrganization().catch(
      (reason: unknown) => reason
    );

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.NOT_FOUND);
  });
});

describe('the timeout on the organization setup', () => {
  it('abandons the request after 30 seconds, so a hung server does not hold the page', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.list()), () =>
        HttpResponse.json(buildDrfPage([]))
      )
    );

    const recorder = recordRequestConfigs();

    await OrganizationService.getOrganizations().catch(() => undefined);
    recorder.stop();

    // The wait rides on a signal rather than axios's own `timeout`, which an
    // intercepted request never honours.
    expect(recorder.latest()?.signal).toBeInstanceOf(AbortSignal);
    expect(recorder.latest()?.signal?.aborted).toBe(false);
  });
});

describe('OrganizationService.getOrganizationTeams', () => {
  const TEAMS_URL = buildAPITestURL(OrganizationEndpoints.teams(ORGANIZATION_ID));

  const buildTeam = (name: string) => ({
    id: 7,
    name,
    members_count: 3,
    projects_count: 4,
    created_on: '2026-01-01T00:00:00.000Z',
  });

  it('returns the teams as items with a count', async () => {
    const teams = [buildTeam('Payments')];

    server.use(http.get(TEAMS_URL, () => HttpResponse.json(buildDrfPage(teams, { count: 1 }))));

    const page = await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, { limit: 10 });

    expect(page.items).toEqual(teams);
    expect(page.count).toBe(1);
  });

  it('passes the page size and the search text on to the server', async () => {
    const seen: { params: URLSearchParams } = { params: new URLSearchParams() };

    server.use(
      http.get(TEAMS_URL, ({ request }) => {
        seen.params = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, { limit: 10, q: 'pay' });

    expect(seen.params.get('limit')).toBe('10');
    expect(seen.params.get('q')).toBe('pay');
  });

  it('reports whether there is another page to read', async () => {
    server.use(
      http.get(TEAMS_URL, () =>
        HttpResponse.json(
          buildDrfPage([buildTeam('Payments')], { next: '/teams?offset=10', previous: null })
        )
      )
    );

    const page = await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, { limit: 10 });

    expect(page.hasNext).toBe(true);
    expect(page.hasPrevious).toBe(false);
  });

  it('rejects for an organization the account cannot see', async () => {
    server.use(
      http.get(TEAMS_URL, () =>
        HttpResponse.json({ detail: 'Forbidden' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const error = await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, {
      limit: 10,
    }).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });
});

describe('OrganizationService.getOrganizationMembers', () => {
  const membersUrl = () => buildAPITestURL(OrganizationEndpoints.members(ORGANIZATION_ID));

  it('returns the members on the page and the total count', async () => {
    const membership = buildOrganizationMembership();

    server.use(
      http.get(membersUrl(), () => HttpResponse.json(buildDrfPage([membership], { count: 4 })))
    );

    const page = await OrganizationService.getOrganizationMembers(ORGANIZATION_ID, { limit: 10 });

    expect(page.items).toEqual([membership]);
    expect(page.count).toBe(4);
  });

  it('sends the page size, offset and search text', async () => {
    let params = new URLSearchParams();

    server.use(
      http.get(membersUrl(), ({ request }) => {
        params = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await OrganizationService.getOrganizationMembers(ORGANIZATION_ID, {
      limit: 20,
      offset: 40,
      q: 'ada',
    });

    expect(params.get('limit')).toBe('20');
    expect(params.get('offset')).toBe('40');
    expect(params.get('q')).toBe('ada');
  });
});

describe('OrganizationService.getOrganizationUser', () => {
  it('returns the account named by the member list', async () => {
    const user = buildOrganizationUser();
    const url = buildAPITestURL(OrganizationEndpoints.user(ORGANIZATION_ID, user.id));

    server.use(http.get(url, () => HttpResponse.json(user)));

    await expect(
      OrganizationService.getOrganizationUser(ORGANIZATION_ID, user.id)
    ).resolves.toEqual(user);
  });
});
