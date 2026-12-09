import { describe, expect, it } from 'vitest';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { buildRecentIssue, buildVulnerability } from '@tests/factories';

import {
  countByScanType,
  describeIssues,
  filterByScanType,
  getLargestCount,
  getScanTypeIcon,
  rankIssues,
  sortIssues,
} from './describe-issues';

describe('describeIssues', () => {
  it('names an issue from the catalogue', () => {
    const vulnerability = buildVulnerability();
    const issue = buildRecentIssue({ vulnerability: vulnerability.id });

    expect(describeIssues([issue], [vulnerability])[0].name).toBe(vulnerability.name);
  });

  it('keeps the count the endpoint reported', () => {
    const vulnerability = buildVulnerability();
    const issue = buildRecentIssue({ vulnerability: vulnerability.id, count: 42 });

    expect(describeIssues([issue], [vulnerability])[0].count).toBe(42);
  });

  it('reads the kinds of scan a vulnerability is found by', () => {
    const vulnerability = buildVulnerability({
      types: [ENUMS.VULNERABILITY_TYPE.STATIC, ENUMS.VULNERABILITY_TYPE.API],
    });

    const issue = buildRecentIssue({ vulnerability: vulnerability.id });

    expect(describeIssues([issue], [vulnerability])[0].scanTypes).toEqual([
      akMT('static'),
      akMT('api'),
    ]);
  });

  it('states a kind this build has no name for, rather than nothing', () => {
    const vulnerability = buildVulnerability({ types: [99] });
    const issue = buildRecentIssue({ vulnerability: vulnerability.id });

    expect(describeIssues([issue], [vulnerability])[0].scanTypes).toEqual(['99']);
  });

  it('falls back to the id for a vulnerability the catalogue does not carry', () => {
    const issue = buildRecentIssue({ vulnerability: 404 });

    expect(describeIssues([issue], [])[0].name).toBe('404');
  });

  it('falls back the same way before the catalogue has loaded', () => {
    const issue = buildRecentIssue({ vulnerability: 404 });

    expect(describeIssues([issue])[0].name).toBe('404');
  });
});

describe('rankIssues', () => {
  it('numbers the issues in the order it was given them', () => {
    const ranked = rankIssues([
      { name: 'Unused Permissions', count: 12, scanTypes: [] },
      { name: 'Insecure Storage', count: 48, scanTypes: [] },
    ]);

    expect(ranked.map((issue) => issue.name)).toEqual(['Unused Permissions', 'Insecure Storage']);
  });

  it('numbers the issues from one', () => {
    const ranked = rankIssues([
      { name: 'Unused Permissions', count: 12, scanTypes: [] },
      { name: 'Insecure Storage', count: 48, scanTypes: [] },
    ]);

    expect(ranked.map((issue) => issue.rank)).toEqual([1, 2]);
  });

  it('leaves the order of what it was given untouched', () => {
    const issues = [
      { name: 'Unused Permissions', count: 12, scanTypes: [] },
      { name: 'Insecure Storage', count: 48, scanTypes: [] },
    ];

    rankIssues(issues);

    expect(issues[0].name).toBe('Unused Permissions');
  });

  it('keeps the scans that find each issue', () => {
    const ranked = rankIssues([{ name: 'Insecure Storage', count: 48, scanTypes: ['Static'] }]);

    expect(ranked[0].scanTypes).toEqual(['Static']);
  });

  it('ranks nothing when there are no issues', () => {
    expect(rankIssues([])).toEqual([]);
  });
});

describe('getLargestCount', () => {
  it('returns the largest count in the ranking', () => {
    const issues = [
      { name: 'Unused Permissions', count: 12, scanTypes: [] },
      { name: 'Insecure Storage', count: 40, scanTypes: [] },
      { name: 'Tapjacking', count: 7, scanTypes: [] },
    ];

    expect(getLargestCount(issues)).toBe(40);
  });

  it('returns zero for an empty ranking', () => {
    expect(getLargestCount([])).toBe(0);
  });
});

describe('sortIssues', () => {
  const issues = [
    { name: 'Unused Permissions', count: 12, scanTypes: [] },
    { name: 'Insecure Storage', count: 48, scanTypes: [] },
    { name: 'Tapjacking', count: 48, scanTypes: [] },
  ];

  it('orders the issues commonest first by files affected', () => {
    expect(sortIssues(issues, 'files').map((issue) => issue.name)).toEqual([
      'Insecure Storage',
      'Tapjacking',
      'Unused Permissions',
    ]);
  });

  it('orders the issues alphabetically by name', () => {
    expect(sortIssues(issues, 'name').map((issue) => issue.name)).toEqual([
      'Insecure Storage',
      'Tapjacking',
      'Unused Permissions',
    ]);
  });

  it('breaks a tie on name with the commoner issue first', () => {
    const tied = [
      { name: 'Aardvark', count: 2, scanTypes: [] },
      { name: 'Aardvark', count: 9, scanTypes: [] },
    ];

    expect(sortIssues(tied, 'name').map((issue) => issue.count)).toEqual([9, 2]);
  });

  it('leaves the array it was given untouched', () => {
    sortIssues(issues, 'files');

    expect(issues[0].name).toBe('Unused Permissions');
  });

  it('orders nothing when there are no issues', () => {
    expect(sortIssues([], 'files')).toEqual([]);
  });
});

describe('filterByScanType', () => {
  const issues = [
    { name: 'Unused Permissions', count: 12, scanTypes: [akMT('static')] },
    { name: 'Insecure Storage', count: 48, scanTypes: [akMT('static'), akMT('api')] },
    { name: 'Tapjacking', count: 7, scanTypes: [akMT('dynamic')] },
  ];

  it('keeps only the issues that kind of scan finds', () => {
    expect(filterByScanType(issues, akMT('static')).map((issue) => issue.name)).toEqual([
      'Unused Permissions',
      'Insecure Storage',
    ]);
  });

  it('keeps an issue more than one kind of scan finds', () => {
    expect(filterByScanType(issues, akMT('api')).map((issue) => issue.name)).toEqual([
      'Insecure Storage',
    ]);
  });

  it('keeps every issue when no kind is named', () => {
    expect(filterByScanType(issues)).toHaveLength(3);
  });

  it('keeps nothing when no issue comes from that kind', () => {
    expect(filterByScanType(issues, akMT('manual'))).toEqual([]);
  });
});

describe('countByScanType', () => {
  const issues = [
    { name: 'Unused Permissions', count: 12, scanTypes: [akMT('static')] },
    { name: 'Insecure Storage', count: 48, scanTypes: [akMT('static'), akMT('api')] },
    { name: 'Tapjacking', count: 7, scanTypes: [akMT('dynamic')] },
  ];

  it('counts the issues each kind of scan finds', () => {
    expect(countByScanType(issues)).toEqual([
      { scanType: akMT('static'), count: 2 },
      { scanType: akMT('dynamic'), count: 1 },
      { scanType: akMT('api'), count: 1 },
    ]);
  });

  it('leaves out a kind of scan no issue comes from', () => {
    expect(countByScanType(issues).map((entry) => entry.scanType)).not.toContain(akMT('manual'));
  });

  it('counts nothing when there are no issues', () => {
    expect(countByScanType([])).toEqual([]);
  });
});

describe('getScanTypeIcon', () => {
  it('gives each kind of scan a mark of its own', () => {
    const icons = [akMT('static'), akMT('dynamic'), akMT('api'), akMT('manual')].map((scanType) =>
      getScanTypeIcon(scanType)
    );

    expect(new Set(icons).size).toBe(icons.length);
  });

  it('marks a kind this build has no name for rather than leaving it bare', () => {
    expect(getScanTypeIcon('Quantum scan')).toBe('lucide:scan-search');
  });
});
