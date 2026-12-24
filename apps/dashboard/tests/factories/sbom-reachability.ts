import { faker } from '@faker-js/faker';
import type { SbomReachabilityFinding, SbomVulnerabilityAudit } from '@irene/api/services/sbom';

type WitnessNode = NonNullable<SbomReachabilityFinding['witness_nodes']>[number];
type WitnessOwner = NonNullable<WitnessNode['owner']>;

/** A sequence, so no two ids or method names built in a test collide. */
let sequence = 1;
const next = () => sequence++;

const word = () => faker.string.alpha({ length: 6, casing: 'lower' });

/** One method as the engine writes it, with the two ways a screen may read it. */
export interface BuiltFrame {
  signature: string;
  packageName: string;
  shortName: string;
  fullName: string;
}

/** A DEX method signature with its readable forms, so a test asserts against what was built. */
export const buildFrame = (overrides: { packageName?: string } = {}): BuiltFrame => {
  const packageName = overrides.packageName ?? `com.${word()}.${word()}`;
  const className = `${faker.string.alpha({ length: 1, casing: 'upper' })}${word()}`;
  const method = `${word()}${next()}`;

  return {
    signature: `L${packageName.replaceAll('.', '/')}/${className};->${method}(I)V`,
    packageName,
    shortName: `${className}.${method}()`,
    fullName: `${packageName}.${className}.${method}(int)`,
  };
};

const owner = (kind: string, overrides: Partial<WitnessOwner> = {}): WitnessOwner => ({
  kind,
  component_ref: null,
  label: faker.company.name(),
  ...overrides,
});

export const buildAppOwner = (overrides: Partial<WitnessOwner> = {}) => owner('APP', overrides);

export const buildComponentOwner = (overrides: Partial<WitnessOwner> = {}) =>
  owner('COMPONENT', { component_ref: `pkg:maven/${word()}/${word()}@1.0.0`, ...overrides });

export const buildPlatformOwner = (overrides: Partial<WitnessOwner> = {}) =>
  owner('PLATFORM', overrides);

/** The call edges that join the frames in order. */
export const buildWitnessPath = (frames: Pick<BuiltFrame, 'signature'>[]) =>
  frames
    .slice(1)
    .map(({ signature }, index) => ({ caller: frames[index]?.signature ?? '', callee: signature }));

const finding = (
  verdict: string,
  exposure: string,
  overrides: Partial<SbomReachabilityFinding>
): SbomReachabilityFinding => ({
  verdict,
  exposure,
  target_presence: 'PRESENT',
  summary: faker.lorem.sentence(),
  target: null,
  targets: [],
  targets_count: 0,
  blockers: [],
  witness_path: [],
  witness_nodes: [],
  ...overrides,
});

/** A proven path whose frames say who owns them: two of the app's, then two of a library's. */
export const buildOwnedFinding = (overrides: Partial<SbomReachabilityFinding> = {}) => {
  const app = buildAppOwner();
  const library = buildComponentOwner();

  return finding('CONFIRMED_REACHABLE', 'CONFIRMED_EXPOSURE', {
    witness_nodes: [app, app, library, library].map((frameOwner) => ({
      signature: buildFrame().signature,
      note: faker.lorem.sentence(),
      owner: frameOwner,
    })),
    ...overrides,
  });
};

/** A proven path from a backend that sends only the call edges, so nothing is annotated. */
export const buildEdgesFinding = (overrides: Partial<SbomReachabilityFinding> = {}) =>
  finding('CONFIRMED_REACHABLE', 'CONFIRMED_EXPOSURE', {
    witness_path: buildWitnessPath([buildFrame(), buildFrame(), buildFrame()]),
    ...overrides,
  });

/** A path that may exist, with no trace of it. */
export const buildPotentialFinding = (overrides: Partial<SbomReachabilityFinding> = {}) =>
  finding('POTENTIALLY_REACHABLE', 'POTENTIAL_EXPOSURE', overrides);

/** The vulnerable code is present and nothing calls it. */
export const buildNotReachableFinding = (overrides: Partial<SbomReachabilityFinding> = {}) =>
  finding('NO_PATH_FOUND', 'NO_EXPOSURE_OBSERVED', overrides);

/** The analysis could not decide, and says what stopped it. */
export const buildInconclusiveFinding = (overrides: Partial<SbomReachabilityFinding> = {}) =>
  finding('UNKNOWN', 'UNKNOWN', { blockers: ['JNI_REGISTER_NATIVES'], ...overrides });

/** The versions of an audit whose first unaffected version is each of `fixes`. */
export const buildFixedVersions = (...fixes: string[]): SbomVulnerabilityAudit['versions'] =>
  fixes.map((fix) => ({ version: null, versionRange: { version: '0', less_than: fix } }));

/** A vulnerability as found on a component, in the normalised shape a screen reads. */
export const buildSbomVulnerabilityAudit = (
  overrides: Partial<SbomVulnerabilityAudit> = {}
): SbomVulnerabilityAudit => ({
  id: String(next()),
  vulnerability: {
    id: String(next()),
    vulnerabilityId: `CVE-2024-${faker.string.numeric(4)}${next()}`,
    description: faker.lorem.sentence(),
    detail: faker.lorem.paragraph(),
    recommendation: faker.lorem.sentence(),
    sourceName: 'GitHub Advisories',
    sourceUrl: faker.internet.url(),
    ratings: [],
    score: String(faker.number.int({ min: 0, max: 10 })),
    severity: faker.helpers.arrayElement([1, 2, 3, 4, 5, 6, 7] as const),
  },
  versions: buildFixedVersions(faker.system.semver()),
  reachability: null,
  ...overrides,
});
