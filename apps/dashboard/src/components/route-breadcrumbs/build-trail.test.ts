import { describe, expect, it } from 'vitest';

import { buildTrail } from '@/components/route-breadcrumbs/build-trail';
import type { RouteCrumb } from '@/components/route-breadcrumbs/types';

const GROUP = 'storeknox/fake-apps';

const listing: RouteCrumb = { id: 'listing', title: 'Fake apps', group: GROUP, isRoot: true };

const list: RouteCrumb = {
  id: 'list',
  title: 'com.example.app',
  group: GROUP,
  parentId: 'listing',
  fallback: [
    { ...listing, isRoot: false },
    { id: 'list', title: 'com.example.app', group: GROUP },
  ],
};

const details: RouteCrumb = {
  id: 'details',
  title: 'Details',
  group: GROUP,
  parentId: 'list',
  fallback: [
    { ...listing, isRoot: false },
    { ...list, fallback: undefined },
  ],
};

describe('buildTrail', () => {
  it('starts the trail afresh at a root page', () => {
    expect(buildTrail([list, details], listing)).toEqual([listing]);
  });

  it('appends a page to the crumb it sits under', () => {
    expect(buildTrail([listing], list).map((crumb) => crumb.id)).toEqual(['listing', 'list']);

    expect(buildTrail([listing, list], details).map((crumb) => crumb.id)).toEqual([
      'listing',
      'list',
      'details',
    ]);
  });

  it('steps back to a page the trail already holds', () => {
    expect(buildTrail([listing, list, details], list).map((crumb) => crumb.id)).toEqual([
      'listing',
      'list',
    ]);
  });

  it('replaces a sibling rather than growing the trail', () => {
    const ignoredTab: RouteCrumb = {
      id: 'ignored',
      title: 'com.example.app',
      group: GROUP,
      parentId: 'listing',
      siblingIds: ['list'],
    };

    expect(buildTrail([listing, list], ignoredTab).map((crumb) => crumb.id)).toEqual([
      'listing',
      'ignored',
    ]);
  });

  it('falls back to the page’s own trail when there is none to grow', () => {
    expect(buildTrail([], details)).toEqual(details.fallback);
  });

  it('falls back when the trail belongs to another group', () => {
    const elsewhere: RouteCrumb = {
      id: 'inventory',
      title: 'Inventory',
      group: 'storeknox/inventory',
    };

    expect(buildTrail([elsewhere], details)).toEqual(details.fallback);
  });

  it('falls back when the trail names another record', () => {
    const otherApp: RouteCrumb = { id: 'list', title: 'com.other.app', group: GROUP };

    expect(buildTrail([listing, otherApp, details], details)).toEqual(details.fallback);
  });

  it('keeps a page with no fallback as the only crumb', () => {
    const orphan: RouteCrumb = { id: 'orphan', title: 'Orphan', group: GROUP };

    expect(buildTrail([], orphan)).toEqual([orphan]);
  });
});
