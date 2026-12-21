import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PROJECT_LIST_PARAMS,
  FILTER_ALL,
  hasFilters,
  isDefaultListing,
  isUnfiltered,
  PAGE_SIZES,
  toProjectListRequest,
} from '@/features/projects/pages/project-list/list-params';

import { ENUMS } from '@irene/enums';

const defaults = DEFAULT_PROJECT_LIST_PARAMS;

describe('the listing as it opens', () => {
  it('shows the newest upload first, on the smallest page', () => {
    expect(defaults.sortKey).toBe('-last_file_created_on');
    expect(defaults.limit).toBe(PAGE_SIZES[0]);
    expect(defaults.offset).toBe(0);
  });

  it('has nothing filtered or searched', () => {
    expect(isUnfiltered(defaults)).toBe(true);
    expect(hasFilters(defaults)).toBe(false);
    expect(isDefaultListing(defaults)).toBe(true);
  });
});

describe('isUnfiltered', () => {
  it.each([
    ['a search', { query: 'mfva' }],
    ['a team', { team: '7' }],
    ['a platform', { platform: ENUMS.PLATFORM.ANDROID }],
    ['a scan type', { scanType: ENUMS.SCAN_TYPE_FILTER.STATIC_SCAN }],
  ])('is false once %s narrows it', (_, change) => {
    expect(isUnfiltered({ ...defaults, ...change })).toBe(false);
  });

  it('ignores the page and the sort order, which narrow nothing', () => {
    expect(isUnfiltered({ ...defaults, offset: 24, sortKey: 'package_name' })).toBe(true);
  });
});

describe('hasFilters', () => {
  it('counts the three filters the reader can clear', () => {
    expect(hasFilters({ ...defaults, team: '7' })).toBe(true);
    expect(hasFilters({ ...defaults, platform: ENUMS.PLATFORM.IOS })).toBe(true);
    expect(hasFilters({ ...defaults, scanType: ENUMS.SCAN_TYPE_FILTER.API_SCAN })).toBe(true);
  });

  it('does not count the search, which the clear row does not clear', () => {
    expect(hasFilters({ ...defaults, query: 'mfva' })).toBe(false);
  });
});

describe('isDefaultListing', () => {
  it('is false on a later page, where a new upload does not belong', () => {
    expect(isDefaultListing({ ...defaults, offset: 12 })).toBe(false);
  });

  it('is false under another sort order', () => {
    expect(isDefaultListing({ ...defaults, sortKey: 'id' })).toBe(false);
  });
});

describe('toProjectListRequest', () => {
  it('carries the page, the search and the sort order', () => {
    const request = toProjectListRequest({ ...defaults, query: 'mfva', offset: 24 });

    expect(request).toMatchObject({
      limit: defaults.limit,
      offset: 24,
      q: 'mfva',
      sorting: defaults.sortKey,
    });
  });

  it('leaves out a filter left at All rather than sending it as -1', () => {
    const request = toProjectListRequest(defaults);

    expect(defaults.platform).toBe(FILTER_ALL);
    expect(request).not.toHaveProperty('platform');
    expect(request).not.toHaveProperty('scan_type');
    expect(request).not.toHaveProperty('team');
  });

  it('sends each filter the reader has set', () => {
    const request = toProjectListRequest({
      ...defaults,
      platform: ENUMS.PLATFORM.IOS,
      team: '7',
      scanType: ENUMS.SCAN_TYPE_FILTER.DYNAMIC_SCAN,
    });

    expect(request.platform).toBe(ENUMS.PLATFORM.IOS);
    expect(request.team).toBe('7');
    expect(request.scan_type).toBe(ENUMS.SCAN_TYPE_FILTER.DYNAMIC_SCAN);
  });

  it('leaves out a team cleared back to none', () => {
    expect(toProjectListRequest({ ...defaults, team: '' })).not.toHaveProperty('team');
  });
});
