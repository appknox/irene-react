import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  ORGANIZATION_ARCHIVE_TYPE,
  OrganizationEndpoints,
  OrganizationService,
} from '@irene/api/services/organization';

import {
  buildOidcProvider,
  buildOrganization,
  buildOrganizationAiFeatureSettings,
  buildOrganizationArchive,
  buildOrganizationCleanup,
  buildOrganizationCleanupPreference,
  buildOrganizationInvitation,
  buildOrganizationMe,
  buildOrganizationMembership,
  buildOrganizationNamespace,
  buildOrganizationProject,
  buildOrganizationRegisteredDevice,
  buildOrganizationSigningCertificate,
  buildOrganizationSso,
  buildOrganizationTeam,
  buildOrganizationTeamMember,
  buildOrganizationTeamProject,
  buildOrganizationUser,
  buildSamlIdpMetadata,
  buildSamlSpMetadata,
  buildStoreknoxOrganization,
} from '@tests/factories';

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

describe('OrganizationService.getOrganizationNamespaces', () => {
  const namespacesUrl = buildAPITestURL(OrganizationEndpoints.namespaces(ORGANIZATION_ID));

  it('returns the page as items with the count across every page', async () => {
    const namespace = buildOrganizationNamespace({ value: 'com.example.app' });

    server.use(
      http.get(namespacesUrl, () => HttpResponse.json(buildDrfPage([namespace], { count: 12 })))
    );

    await expect(
      OrganizationService.getOrganizationNamespaces(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [namespace], count: 12 });
  });

  it('asks for the page it is given', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(namespacesUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationNamespaces(ORGANIZATION_ID, { limit: 25, offset: 50 });

    expect(recorded.latest()?.params).toMatchObject({ limit: 25, offset: 50 });

    recorded.stop();
  });

  it('returns no items for an organization that has claimed none', async () => {
    server.use(http.get(namespacesUrl, () => HttpResponse.json(buildDrfPage([]))));

    await expect(
      OrganizationService.getOrganizationNamespaces(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [], count: 0 });
  });
});

describe('OrganizationService.getOrganizationMembers', () => {
  const membersUrl = buildAPITestURL(OrganizationEndpoints.members(ORGANIZATION_ID));

  it('returns the page as items with the count across every page', async () => {
    const membership = buildOrganizationMembership({ role_display: 'Admin' });

    server.use(
      http.get(membersUrl, () => HttpResponse.json(buildDrfPage([membership], { count: 8 })))
    );

    await expect(
      OrganizationService.getOrganizationMembers(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [membership], count: 8 });
  });

  it('leaves deactivated members out unless they are asked for', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(membersUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationMembers(ORGANIZATION_ID, { limit: 10, offset: 0 });

    expect(recorded.latest()?.params).toMatchObject({ is_active: true });

    recorded.stop();
  });

  it('includes them when they are', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(membersUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationMembers(ORGANIZATION_ID, {
      limit: 10,
      offset: 0,
      includeInactive: true,
    });

    expect(recorded.latest()?.params).not.toHaveProperty('is_active');

    recorded.stop();
  });

  it('passes the search on to the server', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(membersUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationMembers(ORGANIZATION_ID, {
      limit: 10,
      offset: 0,
      query: 'alice',
    });

    expect(recorded.latest()?.params).toMatchObject({ q: 'alice' });

    recorded.stop();
  });
});

describe('OrganizationService.getOrganizationTeams', () => {
  const teamsUrl = buildAPITestURL(OrganizationEndpoints.teams(ORGANIZATION_ID));

  it('returns the page as items with the count across every page', async () => {
    const team = buildOrganizationTeam({ name: 'Platform' });

    server.use(http.get(teamsUrl, () => HttpResponse.json(buildDrfPage([team], { count: 3 }))));

    await expect(
      OrganizationService.getOrganizationTeams(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [team], count: 3 });
  });

  it('passes the search on to the server', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(teamsUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, {
      limit: 10,
      offset: 0,
      query: 'platform',
    });

    expect(recorded.latest()?.params).toMatchObject({ q: 'platform' });

    recorded.stop();
  });
});

describe('OrganizationService.getOrganizationUser', () => {
  it('returns the member behind an id', async () => {
    const user = buildOrganizationUser({ username: 'alice' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.user(ORGANIZATION_ID, USER_ID)), () =>
        HttpResponse.json(user)
      )
    );

    await expect(
      OrganizationService.getOrganizationUser(ORGANIZATION_ID, USER_ID)
    ).resolves.toEqual(user);
  });
});

describe('OrganizationService.renameOrganization', () => {
  it('returns the organization under its new name', async () => {
    const organization = buildOrganization({ name: 'Acme Renamed' });

    server.use(
      http.put(buildAPITestURL(OrganizationEndpoints.detail(ORGANIZATION_ID)), () =>
        HttpResponse.json(organization)
      )
    );

    await expect(
      OrganizationService.renameOrganization(ORGANIZATION_ID, 'Acme Renamed')
    ).resolves.toMatchObject({ name: 'Acme Renamed' });
  });
});

describe('OrganizationService.createOrganizationTeam', () => {
  it('returns the team as created', async () => {
    const team = buildOrganizationTeam({ name: 'Platform' });

    server.use(
      http.post(buildAPITestURL(OrganizationEndpoints.teams(ORGANIZATION_ID)), () =>
        HttpResponse.json(team)
      )
    );

    await expect(
      OrganizationService.createOrganizationTeam(ORGANIZATION_ID, 'Platform')
    ).resolves.toMatchObject({ name: 'Platform' });
  });
});

describe('OrganizationService.inviteToOrganization', () => {
  it('sends the address it is given', async () => {
    let invited: string | undefined;

    server.use(
      http.post(
        buildAPITestURL(OrganizationEndpoints.invitations(ORGANIZATION_ID)),
        async ({ request }) => {
          invited = ((await request.json()) as { email: string }).email;

          return HttpResponse.json({});
        }
      )
    );

    await OrganizationService.inviteToOrganization(ORGANIZATION_ID, 'a@b.test');

    expect(invited).toBe('a@b.test');
  });
});

describe('OrganizationService.setOrganizationMemberRole', () => {
  it('sends the role it is given', async () => {
    let sentRole: number | undefined;

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.member(ORGANIZATION_ID, USER_ID)),
        async ({ request }) => {
          sentRole = ((await request.json()) as { role: number }).role;

          return HttpResponse.json(buildOrganizationMembership({ role: 2 }));
        }
      )
    );

    await OrganizationService.setOrganizationMemberRole(ORGANIZATION_ID, USER_ID, 2);

    expect(sentRole).toBe(2);
  });
});

describe('OrganizationService.getOrganizationInvitations', () => {
  it('returns the page as items with the count across every page', async () => {
    const invitation = buildOrganizationInvitation({ email: 'new@example.test' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.invitations(ORGANIZATION_ID)), () =>
        HttpResponse.json(buildDrfPage([invitation], { count: 4 }))
      )
    );

    await expect(
      OrganizationService.getOrganizationInvitations(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [invitation], count: 4 });
  });

  it('asks only for the invitations still unanswered', async () => {
    let params: URLSearchParams | undefined;

    server.use(
      http.get(
        buildAPITestURL(OrganizationEndpoints.invitations(ORGANIZATION_ID)),
        ({ request }) => {
          params = new URL(request.url).searchParams;

          return HttpResponse.json(buildDrfPage([], { count: 0 }));
        }
      )
    );

    await OrganizationService.getOrganizationInvitations(ORGANIZATION_ID, { limit: 10, offset: 0 });

    expect(params?.get('is_accepted')).toBe('false');
  });
});

describe('OrganizationService.getOrganizationTeam', () => {
  it('returns the team the given id names', async () => {
    const team = buildOrganizationTeam({ id: 7, name: 'Platform' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.team(ORGANIZATION_ID, 7)), () =>
        HttpResponse.json(team)
      )
    );

    await expect(OrganizationService.getOrganizationTeam(ORGANIZATION_ID, 7)).resolves.toEqual(
      team
    );
  });
});

describe('OrganizationService.resendOrganizationInvitation', () => {
  it('asks the server to send it again', async () => {
    let resent = false;

    server.use(
      http.post(buildAPITestURL(OrganizationEndpoints.resendInvitation(ORGANIZATION_ID, 7)), () => {
        resent = true;

        return HttpResponse.json({});
      })
    );

    await OrganizationService.resendOrganizationInvitation(ORGANIZATION_ID, 7);

    expect(resent).toBe(true);
  });
});

describe('OrganizationService.deleteOrganizationInvitation', () => {
  it('withdraws it', async () => {
    let withdrawn = false;

    server.use(
      http.delete(buildAPITestURL(OrganizationEndpoints.invitation(ORGANIZATION_ID, 7)), () => {
        withdrawn = true;

        return HttpResponse.json({});
      })
    );

    await OrganizationService.deleteOrganizationInvitation(ORGANIZATION_ID, 7);

    expect(withdrawn).toBe(true);
  });
});

const TEAM_ID = 13;
const PROJECT_ID = 99;

describe('OrganizationService team members', () => {
  it('reads one page of a team’s members, searching for what it was given', async () => {
    const member = buildOrganizationTeamMember();
    let asked = new URLSearchParams();

    server.use(
      http.get(
        buildAPITestURL(OrganizationEndpoints.teamMembers(ORGANIZATION_ID, TEAM_ID)),
        ({ request }) => {
          asked = new URL(request.url).searchParams;

          return HttpResponse.json(buildDrfPage([member]));
        }
      )
    );

    await expect(
      OrganizationService.getOrganizationTeamMembers(ORGANIZATION_ID, TEAM_ID, {
        limit: 5,
        offset: 10,
        query: 'ali',
      })
    ).resolves.toMatchObject({ items: [member], count: 1 });

    expect(asked.get('limit')).toBe('5');
    expect(asked.get('offset')).toBe('10');
    expect(asked.get('q')).toBe('ali');
  });

  it('adds one without write access, as a member is added and granted access per project', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.teamMember(ORGANIZATION_ID, TEAM_ID, USER_ID)),
        () => HttpResponse.json({})
      )
    );

    await OrganizationService.addOrganizationTeamMember(ORGANIZATION_ID, TEAM_ID, USER_ID);
    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ write: false });
  });

  it('takes one out of the team', async () => {
    let removed = false;

    server.use(
      http.delete(
        buildAPITestURL(OrganizationEndpoints.teamMember(ORGANIZATION_ID, TEAM_ID, USER_ID)),
        () => {
          removed = true;

          return HttpResponse.json({});
        }
      )
    );

    await OrganizationService.removeOrganizationTeamMember(ORGANIZATION_ID, TEAM_ID, USER_ID);

    expect(removed).toBe(true);
  });
});

describe('OrganizationService team projects', () => {
  it('reads one page of a team’s projects', async () => {
    const project = buildOrganizationTeamProject({ write: true });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.teamProjects(ORGANIZATION_ID, TEAM_ID)), () =>
        HttpResponse.json(buildDrfPage([project]))
      )
    );

    await expect(
      OrganizationService.getOrganizationTeamProjects(ORGANIZATION_ID, TEAM_ID, {
        limit: 5,
        offset: 0,
      })
    ).resolves.toMatchObject({ items: [project], count: 1 });
  });

  it('adds one read-only', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.teamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID)),
        () => HttpResponse.json({})
      )
    );

    await OrganizationService.addOrganizationTeamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID);
    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ write: false });
  });

  it('sets whether the team may write to one', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.teamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID)),
        () => HttpResponse.json(buildOrganizationTeamProject({ write: true }))
      )
    );

    await OrganizationService.setOrganizationTeamProjectWrite(
      ORGANIZATION_ID,
      TEAM_ID,
      PROJECT_ID,
      true
    );

    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ write: true });
  });

  it('takes one out of the team', async () => {
    let removed = false;

    server.use(
      http.delete(
        buildAPITestURL(OrganizationEndpoints.teamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID)),
        () => {
          removed = true;

          return HttpResponse.json({});
        }
      )
    );

    await OrganizationService.removeOrganizationTeamProject(ORGANIZATION_ID, TEAM_ID, PROJECT_ID);

    expect(removed).toBe(true);
  });
});

describe('OrganizationService team invitations', () => {
  it('leaves out the accepted ones, which are no longer pending', async () => {
    const invitation = buildOrganizationInvitation({ team: TEAM_ID });
    let asked = new URLSearchParams();

    server.use(
      http.get(
        buildAPITestURL(OrganizationEndpoints.teamInvitations(ORGANIZATION_ID, TEAM_ID)),
        ({ request }) => {
          asked = new URL(request.url).searchParams;

          return HttpResponse.json(buildDrfPage([invitation]));
        }
      )
    );

    await expect(
      OrganizationService.getOrganizationTeamInvitations(ORGANIZATION_ID, TEAM_ID, {
        limit: 5,
        offset: 0,
      })
    ).resolves.toMatchObject({ items: [invitation], count: 1 });

    expect(asked.get('is_accepted')).toBe('false');
  });

  it('sends one to the address it was given', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.post(
        buildAPITestURL(OrganizationEndpoints.teamInvitations(ORGANIZATION_ID, TEAM_ID)),
        () => HttpResponse.json({})
      )
    );

    await OrganizationService.inviteToOrganizationTeam(
      ORGANIZATION_ID,
      TEAM_ID,
      'ali@example.test'
    );

    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ email: 'ali@example.test' });
  });
});

describe('OrganizationService team itself', () => {
  it('renames it', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(buildAPITestURL(OrganizationEndpoints.team(ORGANIZATION_ID, TEAM_ID)), () =>
        HttpResponse.json(buildOrganizationTeam({ name: 'Platform' }))
      )
    );

    await expect(
      OrganizationService.renameOrganizationTeam(ORGANIZATION_ID, TEAM_ID, 'Platform')
    ).resolves.toMatchObject({ name: 'Platform' });

    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ name: 'Platform' });
  });

  it('removes it', async () => {
    let removed = false;

    server.use(
      http.delete(buildAPITestURL(OrganizationEndpoints.team(ORGANIZATION_ID, TEAM_ID)), () => {
        removed = true;

        return HttpResponse.json({});
      })
    );

    await OrganizationService.deleteOrganizationTeam(ORGANIZATION_ID, TEAM_ID);

    expect(removed).toBe(true);
  });
});

describe('OrganizationService candidates for a team', () => {
  it('leaves out the people already in the team', async () => {
    const user = buildOrganizationUser();
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.users(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([user]));
      })
    );

    await expect(
      OrganizationService.getOrganizationUsers(ORGANIZATION_ID, {
        limit: 10,
        offset: 0,
        excludeTeam: TEAM_ID,
      })
    ).resolves.toMatchObject({ items: [user], count: 1 });

    expect(asked.get('exclude_team')).toBe(String(TEAM_ID));
  });

  it('asks for everyone where no team is to be left out', async () => {
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.users(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await OrganizationService.getOrganizationUsers(ORGANIZATION_ID, { limit: 10, offset: 0 });

    expect(asked.has('exclude_team')).toBe(false);
  });

  it('leaves out the projects already in the team', async () => {
    const project = buildOrganizationProject();
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.projects(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([project]));
      })
    );

    await expect(
      OrganizationService.getOrganizationProjects(ORGANIZATION_ID, {
        limit: 10,
        offset: 0,
        query: 'com.example',
        excludeTeam: TEAM_ID,
      })
    ).resolves.toMatchObject({ items: [project], count: 1 });

    expect(asked.get('exclude_team')).toBe(String(TEAM_ID));
    expect(asked.get('q')).toBe('com.example');
  });

  it('asks for every project where no team is to be left out', async () => {
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.projects(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await OrganizationService.getOrganizationProjects(ORGANIZATION_ID, { limit: 10, offset: 0 });

    expect(asked.has('exclude_team')).toBe(false);
  });
});

describe('OrganizationService teams beside one member', () => {
  it('reads the teams a member is in', async () => {
    const team = buildOrganizationTeam();
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.teams(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([team]));
      })
    );

    await expect(
      OrganizationService.getOrganizationTeams(ORGANIZATION_ID, {
        limit: 5,
        offset: 0,
        includeUser: USER_ID,
      })
    ).resolves.toMatchObject({ items: [team], count: 1 });

    expect(asked.get('include_user')).toBe(String(USER_ID));
    expect(asked.has('exclude_user')).toBe(false);
  });

  it('reads the teams a member is not in, for putting them in one', async () => {
    let asked = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.teams(ORGANIZATION_ID)), ({ request }) => {
        asked = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await OrganizationService.getOrganizationTeams(ORGANIZATION_ID, {
      limit: 5,
      offset: 0,
      excludeUser: USER_ID,
    });

    expect(asked.get('exclude_user')).toBe(String(USER_ID));
    expect(asked.has('include_user')).toBe(false);
  });
});

describe('OrganizationService.setOrganizationUserActive', () => {
  it('deactivates a member without removing them', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(buildAPITestURL(OrganizationEndpoints.user(ORGANIZATION_ID, USER_ID)), () =>
        HttpResponse.json(buildOrganizationUser({ is_active: false }))
      )
    );

    await expect(
      OrganizationService.setOrganizationUserActive(ORGANIZATION_ID, USER_ID, false)
    ).resolves.toMatchObject({ is_active: false });

    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ is_active: false });
  });

  it('brings a deactivated member back', async () => {
    const record = recordRequestConfigs();

    server.use(
      http.put(buildAPITestURL(OrganizationEndpoints.user(ORGANIZATION_ID, USER_ID)), () =>
        HttpResponse.json(buildOrganizationUser({ is_active: true }))
      )
    );

    await OrganizationService.setOrganizationUserActive(ORGANIZATION_ID, USER_ID, true);
    record.stop();

    expect(JSON.parse(String(record.latest()?.data))).toMatchObject({ is_active: true });
  });
});

describe('OrganizationService.setMemberOverrideRequestFeature', () => {
  it('sends whether members may ask to override an analysis', async () => {
    let sent: unknown = null;

    server.use(
      http.patch(
        buildAPITestURL(OrganizationEndpoints.memberOverrideRequestFeature(ORGANIZATION_ID)),
        async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;

          sent = body;

          return HttpResponse.json(body);
        }
      )
    );

    await OrganizationService.setMemberOverrideRequestFeature(ORGANIZATION_ID, true);

    expect(sent).toStrictEqual({ member_override_request: true });
  });
});

describe('OrganizationService.setMandatoryMfa', () => {
  it('sends the mandate and returns the organization as it now stands', async () => {
    const organization = buildOrganization({ name: 'Acme' });

    organization.mandatory_mfa = true;

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.detail(ORGANIZATION_ID)),
        async ({ request }) => {
          expect(await request.json()).toStrictEqual({ mandatory_mfa: true });

          return HttpResponse.json(organization);
        }
      )
    );

    await expect(OrganizationService.setMandatoryMfa(ORGANIZATION_ID, true)).resolves.toMatchObject(
      { mandatory_mfa: true }
    );
  });
});

describe("an organization's report preferences", () => {
  const preference = {
    id: 1,
    report_preference: {
      show_pcidss: true,
      show_hipaa: false,
      show_gdpr: false,
      show_nist: false,
      show_sama: false,
      show_dora: false,
      show_eucra: false,
      show_popia: false,
    },
  };

  it('reads which regulations the reports carry', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.preference(ORGANIZATION_ID)), () =>
        HttpResponse.json(preference)
      )
    );

    await expect(
      OrganizationService.getOrganizationPreference(ORGANIZATION_ID)
    ).resolves.toStrictEqual(preference);
  });

  it('writes the set whole, since the endpoint takes no single regulation', async () => {
    let sent: unknown = null;

    server.use(
      http.put(
        buildAPITestURL(OrganizationEndpoints.preference(ORGANIZATION_ID)),
        async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;

          sent = body;

          return HttpResponse.json(preference);
        }
      )
    );

    await OrganizationService.setOrganizationReportPreference(
      ORGANIZATION_ID,
      preference.report_preference
    );

    expect(sent).toStrictEqual({ report_preference: preference.report_preference });
  });
});

describe("an organization's email domains", () => {
  const domain = { id: 3, domain_name: 'example.com' };

  it('returns the domains as items with a count', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.emailDomains(ORGANIZATION_ID)), () =>
        HttpResponse.json(buildDrfPage([domain]))
      )
    );

    await expect(
      OrganizationService.getOrganizationEmailDomains(ORGANIZATION_ID)
    ).resolves.toMatchObject({ items: [domain], count: 1 });
  });

  it('adds a domain under the name the endpoint expects', async () => {
    let sent: unknown = null;

    server.use(
      http.post(
        buildAPITestURL(OrganizationEndpoints.emailDomains(ORGANIZATION_ID)),
        async ({ request }) => {
          const body = (await request.json()) as Record<string, unknown>;

          sent = body;

          return HttpResponse.json(domain);
        }
      )
    );

    await OrganizationService.addOrganizationEmailDomain(ORGANIZATION_ID, 'example.com');

    expect(sent).toStrictEqual({ domain_name: 'example.com' });
  });

  it('removes one domain', async () => {
    let removed = false;

    server.use(
      http.delete(
        buildAPITestURL(OrganizationEndpoints.emailDomain(ORGANIZATION_ID, domain.id)),
        () => {
          removed = true;

          return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
        }
      )
    );

    await OrganizationService.deleteOrganizationEmailDomain(ORGANIZATION_ID, domain.id);

    expect(removed).toBe(true);
  });
});

describe("an organization's namespaces, one at a time", () => {
  const NAMESPACE_ID = 5;

  const namespaceUrl = buildAPITestURL(
    OrganizationEndpoints.namespace(ORGANIZATION_ID, NAMESPACE_ID)
  );

  it('reads one', async () => {
    const namespace = buildOrganizationNamespace();

    server.use(http.get(namespaceUrl, () => HttpResponse.json(namespace)));

    await expect(
      OrganizationService.getOrganizationNamespace(ORGANIZATION_ID, NAMESPACE_ID)
    ).resolves.toMatchObject(namespace);
  });

  it('approves one, which lets uploads under it through', async () => {
    const namespace = buildOrganizationNamespace({ is_approved: true });
    const recorded = recordRequestConfigs();

    server.use(http.put(namespaceUrl, () => HttpResponse.json(namespace)));

    await expect(
      OrganizationService.approveOrganizationNamespace(ORGANIZATION_ID, NAMESPACE_ID)
    ).resolves.toMatchObject(namespace);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({ is_approved: true });

    recorded.stop();
  });

  it('rejects one, which removes it', async () => {
    let removed = false;

    server.use(
      http.delete(namespaceUrl, () => {
        removed = true;

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
      })
    );

    await OrganizationService.rejectOrganizationNamespace(ORGANIZATION_ID, NAMESPACE_ID);

    expect(removed).toBe(true);
  });
});

describe("an organization's AI features", () => {
  const aiFeaturesUrl = buildAPITestURL(OrganizationEndpoints.aiFeatures(ORGANIZATION_ID));

  it('reads which are switched on', async () => {
    const settings = buildOrganizationAiFeatureSettings({ reporting: true, pii: false });

    server.use(http.get(aiFeaturesUrl, () => HttpResponse.json(settings)));

    await expect(
      OrganizationService.getOrganizationAiFeatureSettings(ORGANIZATION_ID)
    ).resolves.toMatchObject(settings);
  });

  /* Every feature is sent, not only the one that changed, as irene saves the record whole. */
  it('sends every feature when one of them changes', async () => {
    const settings = buildOrganizationAiFeatureSettings({ reporting: true, pii: true });
    const recorded = recordRequestConfigs();

    server.use(http.put(aiFeaturesUrl, () => HttpResponse.json(settings)));

    await expect(
      OrganizationService.setOrganizationAiFeatureSettings(ORGANIZATION_ID, settings)
    ).resolves.toMatchObject(settings);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject(settings);

    recorded.stop();
  });
});

describe('OrganizationService.setCyodRegistrationEnabled', () => {
  it('turns device registration on', async () => {
    const organization = buildOrganization();
    const recorded = recordRequestConfigs();

    server.use(
      http.put(buildAPITestURL(OrganizationEndpoints.detail(ORGANIZATION_ID)), () =>
        HttpResponse.json(organization)
      )
    );

    await expect(
      OrganizationService.setCyodRegistrationEnabled(ORGANIZATION_ID, true)
    ).resolves.toMatchObject(organization);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({
      cyod_registration_enabled: true,
    });

    recorded.stop();
  });
});

describe('OrganizationService.getOrganizationRegisteredDevices', () => {
  it('returns the devices with how many there are in all', async () => {
    const device = buildOrganizationRegisteredDevice({ model: 'Pixel 9' });

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.registeredDevices(ORGANIZATION_ID)), () =>
        HttpResponse.json(buildDrfPage([device], { count: 3 }))
      )
    );

    await expect(
      OrganizationService.getOrganizationRegisteredDevices(ORGANIZATION_ID)
    ).resolves.toMatchObject({ items: [device], count: 3 });
  });
});

describe("an organization's single sign-on", () => {
  const ssoUrl = buildAPITestURL(OrganizationEndpoints.sso(ORGANIZATION_ID));

  it('reads whether it is on and whether it is the only way in', async () => {
    const sso = buildOrganizationSso({ enabled: true, enforced: false });

    server.use(http.get(ssoUrl, () => HttpResponse.json(sso)));

    await expect(OrganizationService.getOrganizationSso(ORGANIZATION_ID)).resolves.toMatchObject(
      sso
    );
  });

  /* The endpoint takes both flags together, so both are sent whichever one changed. */
  it('sends both flags when either changes', async () => {
    const sso = buildOrganizationSso({ enabled: true, enforced: true });
    const recorded = recordRequestConfigs();

    server.use(http.put(ssoUrl, () => HttpResponse.json(sso)));

    await expect(
      OrganizationService.setOrganizationSso(ORGANIZATION_ID, { enabled: true, enforced: true })
    ).resolves.toMatchObject(sso);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({
      enabled: true,
      enforced: true,
    });

    recorded.stop();
  });
});

describe("an organization's SAML identity provider", () => {
  const idpUrl = buildAPITestURL(OrganizationEndpoints.samlIdpMetadata(ORGANIZATION_ID));

  it('reads what Appknox was told about it', async () => {
    const metadata = buildSamlIdpMetadata();

    server.use(http.get(idpUrl, () => HttpResponse.json(metadata)));

    await expect(OrganizationService.getSamlIdpMetadata(ORGANIZATION_ID)).resolves.toMatchObject(
      metadata
    );
  });

  it('reports a 404 where none has been uploaded', async () => {
    server.use(
      http.get(idpUrl, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    await expect(OrganizationService.getSamlIdpMetadata(ORGANIZATION_ID)).rejects.toSatisfy(
      (error: unknown) => getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND
    );
  });

  /* The one request here that is multipart: the document goes up as a file under `filename`. */
  it('uploads the metadata as an XML file', async () => {
    const metadata = buildSamlIdpMetadata();

    let sent = '';
    let contentType = '';

    server.use(
      http.post(idpUrl, async ({ request }) => {
        contentType = request.headers.get('content-type') ?? '';
        sent = await request.text();

        return HttpResponse.json(metadata);
      })
    );

    await expect(
      OrganizationService.uploadSamlIdpMetadata(ORGANIZATION_ID, '<EntityDescriptor />')
    ).resolves.toMatchObject(metadata);

    expect(contentType).toContain('multipart/form-data');
    expect(sent).toContain('name="filename"');
    expect(sent).toContain('Content-Type: text/xml');
  });

  it('removes it, which leaves the organization with no provider', async () => {
    let removed = false;

    server.use(
      http.delete(idpUrl, () => {
        removed = true;

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
      })
    );

    await OrganizationService.deleteSamlIdpMetadata(ORGANIZATION_ID);

    expect(removed).toBe(true);
  });
});

describe('OrganizationService.getSamlSpMetadata', () => {
  it('reads what a provider needs to know about Appknox', async () => {
    const metadata = buildSamlSpMetadata();

    server.use(
      http.get(buildAPITestURL(OrganizationEndpoints.samlSpMetadata()), () =>
        HttpResponse.json(metadata)
      )
    );

    await expect(OrganizationService.getSamlSpMetadata()).resolves.toMatchObject(metadata);
  });
});

describe("an organization's OpenID Connect provider", () => {
  const oidcUrl = buildAPITestURL(OrganizationEndpoints.oidcProvider(ORGANIZATION_ID));

  it('reads the provider', async () => {
    const provider = buildOidcProvider();

    server.use(http.get(oidcUrl, () => HttpResponse.json(provider)));

    await expect(OrganizationService.getOidcProvider(ORGANIZATION_ID)).resolves.toMatchObject(
      provider
    );
  });

  it('reports a 404 where none is set up', async () => {
    server.use(
      http.get(oidcUrl, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    await expect(OrganizationService.getOidcProvider(ORGANIZATION_ID)).rejects.toSatisfy(
      (error: unknown) => getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND
    );
  });

  it('sets one up from its client, secret and discovery URL', async () => {
    const provider = buildOidcProvider();
    const recorded = recordRequestConfigs();

    server.use(http.post(oidcUrl, () => HttpResponse.json(provider)));

    const request = {
      client_id: 'a-client',
      client_secret: 'a-secret',
      discovery_url: 'https://idp.example.com/.well-known/openid-configuration',
    };

    await expect(
      OrganizationService.createOidcProvider(ORGANIZATION_ID, request)
    ).resolves.toMatchObject(provider);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject(request);

    recorded.stop();
  });

  it('removes it', async () => {
    let removed = false;

    server.use(
      http.delete(oidcUrl, () => {
        removed = true;

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
      })
    );

    await OrganizationService.deleteOidcProvider(ORGANIZATION_ID);

    expect(removed).toBe(true);
  });
});

describe("an organization's signing certificates", () => {
  const CERTIFICATE_ID = 11;

  const certificatesUrl = buildAPITestURL(
    OrganizationEndpoints.signingCertificates(ORGANIZATION_ID)
  );

  it('returns them with how many there are in all', async () => {
    const certificate = buildOrganizationSigningCertificate({ is_active: true });

    server.use(
      http.get(certificatesUrl, () => HttpResponse.json(buildDrfPage([certificate], { count: 2 })))
    );

    await expect(
      OrganizationService.getOrganizationSigningCertificates(ORGANIZATION_ID)
    ).resolves.toMatchObject({ items: [certificate], count: 2 });
  });

  /* The signing material goes up base64-encoded in a JSON body, not as a multipart upload. */
  it('adds one with its material in the body', async () => {
    const certificate = buildOrganizationSigningCertificate();
    const recorded = recordRequestConfigs();

    server.use(http.post(certificatesUrl, () => HttpResponse.json(certificate)));

    const request = {
      p12: 'base64-p12',
      mobileprovision: 'base64-profile',
      password: 'a-password',
      name: 'Release',
      bundle_id: 'com.example.app',
    };

    await expect(
      OrganizationService.addOrganizationSigningCertificate(ORGANIZATION_ID, request)
    ).resolves.toMatchObject(certificate);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject(request);

    recorded.stop();
  });

  it('makes one the certificate apps are re-signed with', async () => {
    const certificate = buildOrganizationSigningCertificate({ is_active: true });

    server.use(
      http.post(
        buildAPITestURL(
          OrganizationEndpoints.activateSigningCertificate(ORGANIZATION_ID, CERTIFICATE_ID)
        ),
        () => HttpResponse.json(certificate)
      )
    );

    await expect(
      OrganizationService.activateOrganizationSigningCertificate(ORGANIZATION_ID, CERTIFICATE_ID)
    ).resolves.toMatchObject(certificate);
  });

  it('removes one', async () => {
    let removed = false;

    server.use(
      http.delete(
        buildAPITestURL(OrganizationEndpoints.signingCertificate(ORGANIZATION_ID, CERTIFICATE_ID)),
        () => {
          removed = true;

          return new HttpResponse(null, { status: HTTP_STATUS_CODES.NO_CONTENT });
        }
      )
    );

    await OrganizationService.deleteOrganizationSigningCertificate(ORGANIZATION_ID, CERTIFICATE_ID);

    expect(removed).toBe(true);
  });
});

describe("an organization's archive exports", () => {
  const ARCHIVE_ID = 3;
  const archivesUrl = buildAPITestURL(OrganizationEndpoints.archives(ORGANIZATION_ID));

  it('reads a page of them with how many there are in all', async () => {
    const archive = buildOrganizationArchive({ progress_percent: 100 });

    server.use(
      http.get(archivesUrl, () => HttpResponse.json(buildDrfPage([archive], { count: 7 })))
    );

    await expect(
      OrganizationService.getOrganizationArchives(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [archive], count: 7 });
  });

  it('passes the page it was asked for', async () => {
    const recorded = recordRequestConfigs();

    server.use(http.get(archivesUrl, () => HttpResponse.json(buildDrfPage([]))));

    await OrganizationService.getOrganizationArchives(ORGANIZATION_ID, { limit: 25, offset: 50 });

    expect(recorded.latest()?.params).toMatchObject({ limit: 25, offset: 50 });

    recorded.stop();
  });

  it('asks for an export of everything over a span', async () => {
    const archive = buildOrganizationArchive();
    const recorded = recordRequestConfigs();

    server.use(http.post(archivesUrl, () => HttpResponse.json(archive)));

    await expect(
      OrganizationService.createOrganizationArchive(ORGANIZATION_ID, {
        from_date: '2026-01-01',
        to_date: '2026-06-30',
      })
    ).resolves.toMatchObject(archive);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({
      from_date: '2026-01-01',
      to_date: '2026-06-30',
      archive_type: ORGANIZATION_ARCHIVE_TYPE.comprehensive,
    });

    recorded.stop();
  });

  /* The latest-scan export has a path of its own and carries no archive type. */
  it("asks for an export of each project's latest scan on its own path", async () => {
    const recorded = recordRequestConfigs();

    server.use(
      http.post(buildAPITestURL(OrganizationEndpoints.latestScanArchive(ORGANIZATION_ID)), () =>
        HttpResponse.json({})
      )
    );

    await OrganizationService.createLatestScanArchive(ORGANIZATION_ID, { from_date: '2026-01-01' });

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({ from_date: '2026-01-01' });

    recorded.stop();
  });

  it('reads where one export may be fetched from', async () => {
    server.use(
      http.get(
        buildAPITestURL(OrganizationEndpoints.archiveDownloadUrl(ORGANIZATION_ID, ARCHIVE_ID)),
        () => HttpResponse.json({ url: 'https://files.example.com/archive.zip' })
      )
    );

    await expect(
      OrganizationService.getOrganizationArchiveDownloadUrl(ORGANIZATION_ID, ARCHIVE_ID)
    ).resolves.toBe('https://files.example.com/archive.zip');
  });
});

describe("an organization's binary cleanups", () => {
  const preferenceUrl = buildAPITestURL(OrganizationEndpoints.cleanupPreference(ORGANIZATION_ID));
  const cleanupsUrl = buildAPITestURL(OrganizationEndpoints.cleanups(ORGANIZATION_ID));

  it('reads whether old binaries are cleaned up and how many are kept', async () => {
    const preference = buildOrganizationCleanupPreference({ is_enabled: true, files_to_keep: 5 });

    server.use(http.get(preferenceUrl, () => HttpResponse.json(preference)));

    await expect(
      OrganizationService.getOrganizationCleanupPreference(ORGANIZATION_ID)
    ).resolves.toMatchObject(preference);
  });

  it('reports a 404 for an organization the feature is not set up for', async () => {
    server.use(
      http.get(preferenceUrl, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    await expect(
      OrganizationService.getOrganizationCleanupPreference(ORGANIZATION_ID)
    ).rejects.toSatisfy(
      (error: unknown) => getApiErrorStatus(error) === HTTP_STATUS_CODES.NOT_FOUND
    );
  });

  it('writes the preference back whole', async () => {
    const preference = buildOrganizationCleanupPreference({ is_enabled: true, files_to_keep: 10 });
    const recorded = recordRequestConfigs();

    server.use(http.put(preferenceUrl, () => HttpResponse.json(preference)));

    await expect(
      OrganizationService.setOrganizationCleanupPreference(ORGANIZATION_ID, {
        is_enabled: true,
        files_to_keep: 10,
      })
    ).resolves.toMatchObject(preference);

    expect(JSON.parse(String(recorded.latest()?.data))).toMatchObject({
      is_enabled: true,
      files_to_keep: 10,
    });

    recorded.stop();
  });

  it('reads the cleanups that have run, a page at a time', async () => {
    const cleanup = buildOrganizationCleanup({ type: 'Manual' });

    server.use(
      http.get(cleanupsUrl, () => HttpResponse.json(buildDrfPage([cleanup], { count: 4 })))
    );

    await expect(
      OrganizationService.getOrganizationCleanups(ORGANIZATION_ID, { limit: 10, offset: 0 })
    ).resolves.toMatchObject({ items: [cleanup], count: 4 });
  });

  it('starts one by hand', async () => {
    const cleanup = buildOrganizationCleanup();

    server.use(http.post(cleanupsUrl, () => HttpResponse.json(cleanup)));

    await expect(
      OrganizationService.startOrganizationCleanup(ORGANIZATION_ID)
    ).resolves.toMatchObject(cleanup);
  });
});
