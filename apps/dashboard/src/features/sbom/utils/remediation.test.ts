import { describe, expect, it } from 'vitest';

import {
  buildFixedVersions,
  buildInconclusiveFinding,
  buildNotReachableFinding,
  buildOwnedFinding,
  buildPotentialFinding,
  buildSbomComponent,
  buildSbomVulnerabilityAudit,
} from '@tests/factories';

import type { SbomComponent, SbomVulnerabilityAudit } from '@irene/api/services/sbom';

import { remediationPlan } from './remediation';

const component = (overrides: Partial<SbomComponent> = {}) =>
  buildSbomComponent({
    name: 'xercesimpl',
    version: '2.12.0',
    bomRef: 'maven::xerces:xercesimpl',
    ...overrides,
  });

const audit = (fixes: string[], overrides: Partial<SbomVulnerabilityAudit> = {}) =>
  buildSbomVulnerabilityAudit({
    versions: buildFixedVersions(...fixes),
    reachability: buildOwnedFinding(),
    ...overrides,
  });

describe('remediationPlan', () => {
  it.each([
    ['confirmed', buildOwnedFinding(), true],
    ['potential', buildPotentialFinding(), true],
    ['reachable without an exposure', { verdict: 'REACHABLE' }, true],
    ['not reachable', buildNotReachableFinding(), false],
    ['undecided', buildInconclusiveFinding(), false],
    ['missing', null, false],
  ])('answers for a finding that is %s', (_, reachability, planned) => {
    const plan = remediationPlan(audit(['2.12.2'], { reachability }), component(), []);

    expect(plan !== null).toBe(planned);
  });

  it.each([
    ['without a fix', audit([]), component()],
    ['when the only fix is a downgrade', audit(['2.11.0']), component()],
    ['without a component name', audit(['2.12.2']), component({ name: '' })],
    [
      'when the range would not parse',
      audit([], { versions: [{ version: '1', versionRange: null }] }),
      component(),
    ],
  ])('is none %s', (_, found, on) => {
    expect(remediationPlan(found, on, [])).toBeNull();
  });

  it('is none when only another vulnerability has a fix', () => {
    expect(remediationPlan(audit([]), component(), [audit(['2.12.2'])])).toBeNull();
  });

  it('upgrades to the highest fix of all, and says which one is enough for this', () => {
    const own = audit(['2.12.1']);
    const other = audit(['2.12.10'], { reachability: buildNotReachableFinding() });

    expect(remediationPlan(own, component(), [own, other])).toMatchObject({
      fixVersion: '2.12.10',
      ownFixVersion: '2.12.1',
      coverage: { fixedCount: 2, total: 2 },
      versionUrl: 'https://central.sonatype.com/artifact/xerces/xercesimpl/2.12.10',
    });
  });

  it('counts this vulnerability once, whether or not it is in the list', () => {
    const own = audit(['2.12.2']);
    const unfixed = audit([]);
    const coverage = { version: '2.12.2', fixedCount: 1, total: 2 };

    expect(remediationPlan(own, component(), [unfixed])?.coverage).toEqual(coverage);
    expect(remediationPlan(own, component(), [{ ...own }, unfixed])?.coverage).toEqual(coverage);
    expect(remediationPlan(own, component(), [])?.ownFixVersion).toBeNull();
  });

  it('keeps the build flavour in use', () => {
    const plan = remediationPlan(audit(['32.0.0-android']), component({ version: '31.1-jre' }), []);

    expect(plan?.fixVersion).toBe('32.0.0-jre');
  });

  it.each([
    ['"2.12.0"', '2.12.0', '2.12'],
    ['', null, null],
  ])('reads the current version %j as %s', (version, currentVersion, line) => {
    expect(remediationPlan(audit(['2.12.2']), component({ version }), [])).toMatchObject({
      currentVersion,
      patchLine: line,
    });
  });

  it('looks for the component itself when the app declares it', () => {
    expect(remediationPlan(audit(['2.12.2']), component(), [])).toMatchObject({
      parent: null,
      mavenSteps: {
        target: 'xercesimpl',
        alias: 'libs.xercesimpl',
        importPackage: 'xerces',
        declaredLine: 'implementation("xerces:xercesimpl:2.12.0")',
      },
    });
  });

  it('looks for the parent when the component comes in through one', () => {
    const plan = remediationPlan(
      audit(['2.12.2']),
      component({ isDependency: true, via: 'com.adobe.xmp/xmp-core', viaVersion: '5.1.0' }),
      []
    );

    expect(plan).toMatchObject({
      parent: 'com.adobe.xmp/xmp-core',
      mavenSteps: {
        target: 'xmp-core',
        alias: 'libs.xmp.core',
        importPackage: 'xerces',
        declaredLine: 'implementation("com.adobe.xmp:xmp-core:5.1.0")',
      },
    });
  });

  it.each([
    ['a parent it does not come through', { isDependency: false, via: 'a/b' }],
    ['no parent named', { isDependency: true, via: null }],
  ])('counts a component as declared by the app with %s', (_, overrides) => {
    expect(remediationPlan(audit(['2.12.2']), component(overrides), [])?.parent).toBeNull();
  });

  it('names every advisory the upgrade fixes in the constraint', () => {
    const own = audit(['2.12.2']);
    const other = audit(['2.12.1']);
    const unfixed = audit([]);

    const transitive = component({ isDependency: true, via: 'a/b' });
    const code = remediationPlan(own, transitive, [own, other, unfixed])?.upgrade?.code;

    expect(code).toContain(
      `because("${own.vulnerability.vulnerabilityId}, ${other.vulnerability.vulnerabilityId}")`
    );
  });

  it('has neither steps, link nor snippet when the reference is missing', () => {
    expect(remediationPlan(audit(['2.12.2']), component({ bomRef: '' }), [])).toMatchObject({
      ecosystem: 'other',
      versionUrl: null,
      mavenSteps: null,
      upgrade: null,
    });
  });

  it('has no link and no maven steps outside maven', () => {
    expect(
      remediationPlan(audit(['2.12.2']), component({ bomRef: 'npm::minimist' }), [])
    ).toMatchObject({ ecosystem: 'npm', versionUrl: null, mavenSteps: null });
  });

  it('has no maven steps when the parent has no artifact to search for', () => {
    const nameless = component({ isDependency: true, via: 'com.adobe.xmp/' });

    expect(remediationPlan(audit(['2.12.2']), nameless, [])?.mavenSteps).toBeNull();
  });

  it.each([
    ['2.12.0', 'xercesimpl 2.12.0'],
    ['', 'xercesimpl'],
  ])('labels the library to retest at version %j as %s', (version, library) => {
    expect(remediationPlan(audit(['2.12.2']), component({ version }), [])?.library).toBe(library);
  });
});
