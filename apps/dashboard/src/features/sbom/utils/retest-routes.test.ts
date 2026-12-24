import { describe, expect, it } from 'vitest';

import {
  buildAppOwner,
  buildComponentOwner,
  buildEdgesFinding,
  buildFrame,
  buildNotReachableFinding,
  buildOwnedFinding,
  buildPlatformOwner,
  buildSbomVulnerabilityAudit,
  buildWitnessPath,
} from '@tests/factories';

import { appCallerIndex, libraryEntryIndex, retestRoutes } from './retest-routes';

const frame = (packageName: string | null, owner: { kind: string } | null = null) => ({
  packageName,
  owner,
});

describe('where the library is entered and called from', () => {
  it('finds the library by its package when nobody owns the frames', () => {
    const frames = [
      frame('com.example'),
      frame('com.example.util'),
      frame('org.apache.commons.text'),
      frame('org.apache.commons.text.lookup'),
    ];

    expect(libraryEntryIndex(frames, 'org.apache.commons')).toBe(2);
    expect(appCallerIndex(frames, 'org.apache.commons')).toBe(1);
  });

  it('takes the last app frame before the library when the frames have owners', () => {
    const frames = [
      frame('com.example', buildAppOwner()),
      frame('com.example', buildAppOwner()),
      frame('android.os', buildPlatformOwner()),
      frame('okio', buildComponentOwner()),
    ];

    expect(appCallerIndex(frames, null)).toBe(1);
  });

  it('has no caller when the entry point calls the library itself', () => {
    expect(appCallerIndex([frame('com.example'), frame('xerces')], 'xerces')).toBeNull();
  });

  it.each([
    ['the group is not the package', 'xerces'],
    ['there is no group to match', null],
  ])('guesses no caller when %s', (_, libraryPackage) => {
    const frames = [
      frame('com.example'),
      frame(null),
      frame('org.apache.xerces.parsers'),
      frame('xercesx'),
    ];

    expect(libraryEntryIndex(frames, libraryPackage)).toBe(-1);
    expect(appCallerIndex(frames, libraryPackage)).toBeNull();
  });
});

describe('retestRoutes', () => {
  const frames = [buildFrame(), buildFrame(), buildFrame({ packageName: 'org.lib' })];

  const auditOn = (path: typeof frames) =>
    buildSbomVulnerabilityAudit({
      reachability: buildEdgesFinding({ witness_path: buildWitnessPath(path) }),
    });

  it('puts the vulnerabilities reached the same way on one row', () => {
    const audits = [auditOn(frames), auditOn(frames), auditOn(frames.slice(1))];
    const [first, second, third] = audits.map(({ vulnerability }) => vulnerability.vulnerabilityId);

    expect(retestRoutes(audits, 'org.lib')).toEqual([
      {
        entry: frames[0]?.shortName,
        caller: frames[1]?.shortName,
        advisories: `${first}, ${second}`,
      },
      { entry: frames[1]?.shortName, caller: null, advisories: third },
    ]);
  });

  it('leaves out what cannot be reached and what has no path', () => {
    const { witness_nodes } = buildOwnedFinding();

    expect(
      retestRoutes(
        [
          buildSbomVulnerabilityAudit(),
          buildSbomVulnerabilityAudit({
            reachability: buildNotReachableFinding({ witness_nodes }),
          }),
          buildSbomVulnerabilityAudit({ reachability: buildEdgesFinding({ witness_path: [] }) }),
        ],
        null
      )
    ).toEqual([]);
  });
});
