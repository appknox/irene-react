import type { SbomComponent, SbomVulnerabilityAudit } from '@irene/api/services/sbom';

import { cleanVersion } from '@/relations/sbom';

import {
  applicableFixVersion,
  highestVersion,
  matchFlavour,
  patchLine,
  upgradeCoverage,
} from './fix-version';

import {
  catalogAlias,
  coordinateOf,
  ecosystemOf,
  mavenCentralUrl,
  mavenGroup,
  parentCoordinate,
} from './package-coordinate';

import { isReachableOrPotentialFinding } from './reachability';
import { gradleDeclaredLine, gradleInsightCommand, upgradeSnippet } from './remediation-snippets';
import { retestRoutes } from './retest-routes';
import { parseVersions } from './version-range';

/** The version that fixes one vulnerability, `null` when none is above the one in use. */
function fixVersionOf(audit: SbomVulnerabilityAudit, current: string | null) {
  const fixes = parseVersions(audit.versions).flatMap(({ range }) => range?.fixedRange ?? []);

  return matchFlavour(applicableFixVersion(fixes, current), current);
}

/** What the component is called and where it comes from. */
function describeComponent(component: SbomComponent) {
  const { bomRef, isDependency, via, viaVersion } = component;
  const ecosystem = ecosystemOf(bomRef);

  return {
    ecosystem,
    name: component.name,
    coordinate: coordinateOf(bomRef),
    currentVersion: cleanVersion(component.version) || null,
    /** What brings the component in, `null` when the app declares it. */
    parent: isDependency && via ? via : null,
    parentVersion: viaVersion || null,
    /** What the build file declares: the parent whenever one is named, whatever `isDependency` says. */
    declaredCoordinate: parentCoordinate(via, ecosystem) ?? coordinateOf(bomRef),
  };
}

type DescribedComponent = ReturnType<typeof describeComponent>;

/** The values of the Gradle walkthrough, `null` when there is nothing to search a build file for. */
function mavenSteps(component: DescribedComponent) {
  const { ecosystem, name, coordinate, currentVersion, parent, parentVersion } = component;
  const target = parent === null ? name : parent.split(/[/:]/).pop();

  if (ecosystem !== 'maven' || !coordinate || !target) {
    return null;
  }

  return {
    target,
    alias: catalogAlias(target),
    importPackage: mavenGroup(coordinate) ?? name,
    declaredLine: gradleDeclaredLine(
      component.declaredCoordinate,
      parent === null ? currentVersion : parentVersion
    ),
    insightCommand: gradleInsightCommand(coordinate),
  };
}

/** The advisories the upgrade fixes. This one's is always among them, as it has a fix. */
const advisoriesOf = (audits: SbomVulnerabilityAudit[]) =>
  audits
    .map(({ vulnerability }) => vulnerability.vulnerabilityId)
    .filter(Boolean)
    .join(', ');

/**
 * How to fix a vulnerability by upgrading its component, `null` when it needs
 * no fix, has none, or the component has no name.
 *
 * One upgrade serves every vulnerability of the component, so it goes to the
 * highest of their fixes, and `ownFixVersion` says when a lower one is enough
 * for this vulnerability.
 *
 * @param audit - The vulnerability.
 * @param component - The component it was found on.
 * @param audits - Every vulnerability of the component, with or without `audit`.
 */
export function remediationPlan(
  audit: SbomVulnerabilityAudit,
  component: SbomComponent,
  audits: SbomVulnerabilityAudit[]
) {
  const described = describeComponent(component);
  const { ecosystem, name, coordinate, currentVersion, parent } = described;
  const ownFix = fixVersionOf(audit, currentVersion);

  if (!isReachableOrPotentialFinding(audit.reachability) || !ownFix || !name) {
    return null;
  }

  const all = audits.some(({ id }) => id === audit.id) ? audits : [audit, ...audits];
  const coverage = upgradeCoverage(all.map((each) => fixVersionOf(each, currentVersion)));
  const fixVersion = highestVersion([coverage.version, ownFix]) ?? ownFix;
  const isMaven = ecosystem === 'maven';
  const advisories = advisoriesOf(all.filter((each) => fixVersionOf(each, currentVersion)));

  return {
    ecosystem,
    component: name,
    currentVersion,
    fixVersion,
    ownFixVersion: ownFix === fixVersion ? null : ownFix,
    versionUrl: isMaven ? mavenCentralUrl(coordinate, fixVersion) : null,
    patchLine: patchLine(currentVersion, fixVersion),
    coverage,
    parent,
    mavenSteps: mavenSteps(described),
    upgrade: coordinate
      ? upgradeSnippet({ ecosystem, coordinate, fixVersion, advisories, isTransitive: !!parent })
      : null,
    retest: retestRoutes(all, isMaven ? mavenGroup(coordinate) : null),
    library: [name, currentVersion].filter(Boolean).join(' '),
  };
}

/** How to fix one vulnerability by upgrading its component. */
export type RemediationPlan = NonNullable<ReturnType<typeof remediationPlan>>;
