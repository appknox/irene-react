import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addressOfCrumb,
  crumbDeclaredFor,
  readTrail,
  registerCrumbAddressResolver,
  registerCrumbDeclaration,
  saveTrail,
  trailFor,
  type AkTrailCrumb,
} from '@irene/ui/ak-route-breadcrumbs/helpers';

/** What the host records the trail under, which both apps read. */
const TRAIL_RECORD = 'lastBreadcrumbsState';

const ORGANIZATION: AkTrailCrumb = {
  title: 'Organization',
  route: 'authenticated.dashboard.organization.users',
  to: '/dashboard/organization/users',
  isRootCrumb: true,
};

const ORGANIZATION_ABOVE: AkTrailCrumb = { ...ORGANIZATION, isRootCrumb: false };

const SETTINGS: AkTrailCrumb = {
  title: 'Settings',
  route: 'authenticated.dashboard.organization-settings.index',
  to: '/dashboard/organization/settings',
  parentCrumb: ORGANIZATION_ABOVE,
};

const SERVICE_ACCOUNT: AkTrailCrumb = {
  title: 'Service Account',
  route: 'authenticated.dashboard.organization-settings.service-account',
  to: '/dashboard/organization/settings/service-account',
  siblingRoutes: ['authenticated.dashboard.organization-settings.integrations'],
  parentCrumb: SETTINGS,
};

const INTEGRATIONS: AkTrailCrumb = {
  title: 'Integrations',
  route: 'authenticated.dashboard.organization-settings.integrations',
  to: '/dashboard/organization/settings/integrations',
  parentCrumb: SETTINGS,
};

const TEAM: AkTrailCrumb = {
  title: 'Platform',
  route: 'authenticated.dashboard.organization.teams.team',
  to: '/dashboard/organization/teams/4',
  models: ['4'],
  parentCrumb: SETTINGS,
};

const ANOTHER_TEAM: AkTrailCrumb = { ...TEAM, title: 'Security', to: '/x/9', models: ['9'] };

const titlesOf = (trail: AkTrailCrumb[]) => trail.map((step) => step.title);

/** The record as the host leaves it: the page it was worked out for, and the trail. */
const recorded = (route: string, items: AkTrailCrumb[]) => saveTrail(route, items);

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('what the pages of a screen declare', () => {
  it('reads a page back by the host’s name for it', () => {
    registerCrumbDeclaration(() => [SERVICE_ACCOUNT]);

    expect(crumbDeclaredFor(SERVICE_ACCOUNT.route)?.title).toBe('Service Account');
  });

  // The host names a page's own route and its index route alike.
  it('treats a page’s index route as the page itself', () => {
    registerCrumbDeclaration(() => [SETTINGS]);

    expect(crumbDeclaredFor('authenticated.dashboard.organization-settings')?.title).toBe(
      'Settings'
    );
  });

  it('knows nothing of a page this app does not draw', () => {
    expect(crumbDeclaredFor('authenticated.dashboard.billing')).toBeUndefined();
  });
});

describe('where a step goes', () => {
  it('follows the address a step of this app’s own carries', () => {
    expect(addressOfCrumb(SETTINGS)).toBe('/dashboard/organization/settings');
  });

  // A step the host recorded names its route and the record it is of, and carries no address.
  it('builds the address of a host-recorded step from what it is of', () => {
    registerCrumbAddressResolver((route, models) =>
      route === TEAM.route ? `/dashboard/organization/teams/${models[0]}` : undefined
    );

    expect(addressOfCrumb({ title: 'Platform', route: TEAM.route, models: ['4'] })).toBe(
      '/dashboard/organization/teams/4'
    );
  });

  it('falls back to what the screen’s pages declare', () => {
    registerCrumbDeclaration(() => [INTEGRATIONS]);

    expect(addressOfCrumb({ title: 'Integrations', route: INTEGRATIONS.route })).toBe(
      '/dashboard/organization/settings/integrations'
    );
  });

  it('gives nothing for a page no screen knows', () => {
    expect(
      addressOfCrumb({ title: 'Billing', route: 'authenticated.dashboard.billing' })
    ).toBeUndefined();
  });
});

describe('the recorded trail', () => {
  it('reads back what was recorded', () => {
    recorded(SETTINGS.route, [ORGANIZATION_ABOVE, SETTINGS]);

    expect(readTrail()?.route).toBe(SETTINGS.route);
    expect(titlesOf(readTrail()?.items ?? [])).toEqual(['Organization', 'Settings']);
  });

  it('reads nothing where nothing was recorded', () => {
    expect(readTrail()).toBeUndefined();
  });

  // Whatever else wrote there, the trail is simply worked out again.
  it('reads nothing where what is recorded cannot be parsed', () => {
    window.sessionStorage.setItem(TRAIL_RECORD, 'not json');

    expect(readTrail()).toBeUndefined();
  });

  it('carries on where the browser keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage is full');
    });

    expect(() => saveTrail(SETTINGS.route, [SETTINGS])).not.toThrow();

    vi.restoreAllMocks();
  });
});

describe('the trail above a page', () => {
  it('starts again under a page that is the top of its part of the product', () => {
    recorded(SETTINGS.route, [ORGANIZATION_ABOVE, SETTINGS]);

    expect(trailFor(ORGANIZATION)).toEqual([]);
  });

  it('works itself out from the page’s own declaration where nothing is recorded', () => {
    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual([
      'Organization',
      'Settings',
      'Service Account',
    ]);
  });

  // Every page the host opened was already worked out by irene itself.
  it('is what was recorded where that was recorded for this very page', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual(['Organization', 'Service Account']);
  });

  it('follows the page it was reached from', () => {
    recorded(SETTINGS.route, [ORGANIZATION_ABOVE, SETTINGS]);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual([
      'Organization',
      'Settings',
      'Service Account',
    ]);
  });

  it('replaces the page beside it rather than following it, as a row of tabs does', () => {
    recorded(INTEGRATIONS.route, [ORGANIZATION_ABOVE, SETTINGS, INTEGRATIONS]);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual([
      'Organization',
      'Settings',
      'Service Account',
    ]);
  });

  // The page left names this one beside it, rather than the other way round.
  it('replaces it where the page left is the one that names them as beside each other', () => {
    registerCrumbDeclaration(() => [SERVICE_ACCOUNT]);
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(INTEGRATIONS))).toEqual(['Organization', 'Settings', 'Integrations']);
  });

  it('cuts back to a page already in it, which is where the reader went back to', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(SETTINGS))).toEqual(['Organization', 'Settings']);
  });

  // The same page of another record is a page of its own, not one already walked through.
  it('does not cut back for the same page of a different record', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, TEAM, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(ANOTHER_TEAM))).toEqual([
      'Organization',
      'Settings',
      'Platform',
      'Service Account',
      'Security',
    ]);
  });

  it('cuts back to the same page of the same record', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, TEAM, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(TEAM))).toEqual(['Organization', 'Settings', 'Platform']);
  });

  it('works itself out again where the page was not reached from the end of the trail', () => {
    recorded('authenticated.dashboard.billing', [ORGANIZATION_ABOVE, SETTINGS]);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual([
      'Organization',
      'Settings',
      'Service Account',
    ]);
  });

  it('works itself out again where what is recorded holds no steps at all', () => {
    recorded(SETTINGS.route, []);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual([
      'Organization',
      'Settings',
      'Service Account',
    ]);
  });

  it('is the page alone where it declares nothing above it', () => {
    expect(
      titlesOf(trailFor({ title: 'Billing', route: 'authenticated.dashboard.billing' }))
    ).toEqual(['Billing']);
  });
});

describe('moving back to a page the trail already holds', () => {
  // A tab reached from one already in the trail, which is the row's own move.
  const SIBLING_OF_INTEGRATIONS: AkTrailCrumb = {
    ...SERVICE_ACCOUNT,
    siblingRoutes: [INTEGRATIONS.route],
  };

  it('cuts the trail back to it rather than drawing it twice', () => {
    recorded(SIBLING_OF_INTEGRATIONS.route, [
      ORGANIZATION_ABOVE,
      INTEGRATIONS,
      SIBLING_OF_INTEGRATIONS,
    ]);

    expect(titlesOf(trailFor(INTEGRATIONS))).toEqual(['Organization', 'Integrations']);
  });

  it('cuts it back when the page continues the trail rather than sitting beside it', () => {
    recorded(TEAM.route, [ORGANIZATION_ABOVE, INTEGRATIONS, TEAM]);

    expect(titlesOf(trailFor(INTEGRATIONS))).toEqual(['Organization', 'Integrations']);
  });

  it('draws the step as the open page names it, not as the record left it', () => {
    const stale: AkTrailCrumb = { ...INTEGRATIONS, title: 'Integrations ()' };

    recorded(SIBLING_OF_INTEGRATIONS.route, [ORGANIZATION_ABOVE, stale, SIBLING_OF_INTEGRATIONS]);

    expect(titlesOf(trailFor(INTEGRATIONS))).toEqual(['Organization', 'Integrations']);
  });

  it('tells one record of a page from another', () => {
    recorded(ANOTHER_TEAM.route, [ORGANIZATION_ABOVE, TEAM, ANOTHER_TEAM]);

    expect(titlesOf(trailFor(ANOTHER_TEAM))).toEqual(['Organization', 'Platform', 'Security']);
  });
});
