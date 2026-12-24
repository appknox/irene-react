import { faker } from '@faker-js/faker';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  declaredCrumb,
  readTrail,
  registerCrumbs,
  saveTrail,
  trailFor,
  type TrailCrumb,
} from '@irene/ui/ak-route-breadcrumbs/helpers';

/** What the host records the trail under, which both apps read. */
const TRAIL_RECORD = 'lastBreadcrumbsState';

const ORGANIZATION: TrailCrumb = {
  title: 'Organization',
  route: 'authenticated.dashboard.organization.users',
  to: '/dashboard/organization/users',
  isRootCrumb: true,
};

const ORGANIZATION_ABOVE: TrailCrumb = { ...ORGANIZATION, isRootCrumb: false };

const SETTINGS: TrailCrumb = {
  title: 'Settings',
  route: 'authenticated.dashboard.organization-settings.index',
  to: '/dashboard/organization/settings',
  parentCrumb: ORGANIZATION_ABOVE,
};

const SERVICE_ACCOUNT: TrailCrumb = {
  title: 'Service Account',
  route: 'authenticated.dashboard.organization-settings.service-account',
  to: '/dashboard/organization/settings/service-account',
  siblingRoutes: ['authenticated.dashboard.organization-settings.integrations'],
  parentCrumb: SETTINGS,
};

const INTEGRATIONS: TrailCrumb = {
  title: 'Integrations',
  route: 'authenticated.dashboard.organization-settings.integrations',
  to: '/dashboard/organization/settings/integrations',
  parentCrumb: SETTINGS,
};

const TEAM: TrailCrumb = {
  title: 'Platform',
  route: 'authenticated.dashboard.organization.teams.team',
  to: '/dashboard/organization/teams/4',
  models: ['4'],
  parentCrumb: SETTINGS,
};

const ANOTHER_TEAM: TrailCrumb = { ...TEAM, title: 'Security', to: '/x/9', models: ['9'] };

const titlesOf = (trail: TrailCrumb[]) => trail.map((step) => step.title);

/** The record as the host leaves it: the page it was worked out for, and the trail. */
const recorded = (route: string, items: TrailCrumb[]) => saveTrail(route, items);

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('what the pages of a screen declare', () => {
  it('reads a page back by the host’s name for it', () => {
    registerCrumbs(() => [SERVICE_ACCOUNT]);

    expect(declaredCrumb(SERVICE_ACCOUNT.route)?.title).toBe('Service Account');
  });

  /* The host names a page's own route and its index route alike. */
  it('treats a page’s index route as the page itself', () => {
    registerCrumbs(() => [SETTINGS]);

    expect(declaredCrumb('authenticated.dashboard.organization-settings')?.title).toBe('Settings');
  });

  it('knows nothing of a page this app does not draw', () => {
    expect(declaredCrumb('authenticated.dashboard.billing')).toBeUndefined();
  });

  /* A step the host recorded names the record it was of, and the page says where that record's page is. */
  it('hands a declaration the record a step was recorded for', () => {
    const recordId = faker.string.numeric(4);

    registerCrumbs((models) =>
      models.length > 0 ? [{ ...TEAM, to: `/dashboard/organization/teams/${models[0]}` }] : []
    );

    expect(declaredCrumb(TEAM.route, [recordId])?.to).toBe(
      `/dashboard/organization/teams/${recordId}`
    );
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

  /* Whatever else wrote there, the trail is simply worked out again. */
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

  /* Every page the host opened was already worked out by irene itself. */
  it('is what was recorded where that was recorded for this very page', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(SERVICE_ACCOUNT))).toEqual(['Organization', 'Service Account']);
  });

  /* A typed address opens the same page of another record, which the record knows nothing of. */
  it('works itself out again where the same page was recorded for another record', () => {
    recorded(TEAM.route, [ORGANIZATION_ABOVE, SERVICE_ACCOUNT, TEAM]);

    expect(titlesOf(trailFor(ANOTHER_TEAM))).toEqual(['Organization', 'Settings', 'Security']);
  });

  it('is what was recorded where that was for the same page of the same record', () => {
    recorded(TEAM.route, [ORGANIZATION_ABOVE, SERVICE_ACCOUNT, TEAM]);

    expect(titlesOf(trailFor(TEAM))).toEqual(['Organization', 'Service Account', 'Platform']);
  });

  /* The host leaves the models out, or empty, for a page it does not name by a record. */
  it.each([
    ['the recorded step names no record', { ...TEAM, models: undefined }, ANOTHER_TEAM],
    ['the recorded step names an empty record', { ...TEAM, models: [] }, ANOTHER_TEAM],
    ['the open page names no record', TEAM, { ...ANOTHER_TEAM, models: undefined }],
  ])('is what was recorded where %s', (_, step, open) => {
    recorded(TEAM.route, [ORGANIZATION_ABOVE, SERVICE_ACCOUNT, step]);

    expect(titlesOf(trailFor(open))).toEqual(['Organization', 'Service Account', 'Platform']);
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

  /* The page left names this one beside it, rather than the other way round. */
  it('replaces it where the page left is the one that names them as beside each other', () => {
    registerCrumbs(() => [SERVICE_ACCOUNT]);
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(INTEGRATIONS))).toEqual(['Organization', 'Settings', 'Integrations']);
  });

  it('cuts back to a page already in it, which is where the reader went back to', () => {
    recorded(SERVICE_ACCOUNT.route, [ORGANIZATION_ABOVE, SETTINGS, SERVICE_ACCOUNT]);

    expect(titlesOf(trailFor(SETTINGS))).toEqual(['Organization', 'Settings']);
  });

  /* The same page of another record is a page of its own, not one already walked through. */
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
