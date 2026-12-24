import type { SbomEcosystem } from './package-coordinate';

/** The line that declares a dependency, without a colon left hanging when the version is unknown. */
export const gradleDeclaredLine = (coordinate: string, version: string | null) =>
  `implementation("${[coordinate, version].filter(Boolean).join(':')}")`;

/** The command that says which version Gradle resolves, and why. */
export const gradleInsightCommand = (coordinate: string) =>
  [
    './gradlew :app:dependencyInsight \\',
    `    --dependency ${coordinate} \\`,
    '    --configuration releaseRuntimeClasspath',
  ].join('\n');

const gradleConstraint = (coordinate: string, fixVersion: string, advisories: string) =>
  [
    'dependencies {',
    '    constraints {',
    `        implementation("${coordinate}:${fixVersion}") {`,
    `            because("${advisories}")`,
    '        }',
    '    }',
    '}',
  ].join('\n');

const gradleDirect = (coordinate: string, fixVersion: string) =>
  ['dependencies {', `    implementation("${coordinate}:${fixVersion}")`, '}'].join('\n');

/** The SBOM does not record the package manager, so the pin of each is shown. */
const npmOverrides = (name: string, fixVersion: string) =>
  [
    '// npm 8.3+',
    `"overrides": { "${name}": "${fixVersion}" }`,
    '',
    '// yarn',
    `"resolutions": { "${name}": "${fixVersion}" }`,
    '',
    '// pnpm',
    `"pnpm": { "overrides": { "${name}": "${fixVersion}" } }`,
  ].join('\n');

const podfile = (name: string, fixVersion: string) =>
  [`pod '${name}', '~> ${fixVersion}'`, '', `# then: pod update ${name}`].join('\n');

/** What an upgrade snippet is written from. */
interface Upgrade {
  ecosystem: SbomEcosystem;
  coordinate: string;
  fixVersion: string;
  /** The advisories the upgrade fixes, which a Gradle constraint gives as its reason. */
  advisories: string;
  isTransitive: boolean;
}

/**
 * The change that upgrades a dependency, and the file it goes in.
 *
 * A dependency that comes in through another is pinned rather than declared.
 * `null` for an ecosystem without a form of its own, whose project a Gradle
 * snippet would not fit.
 */
export function upgradeSnippet(upgrade: Upgrade) {
  const { ecosystem, coordinate, fixVersion, advisories, isTransitive } = upgrade;

  if (ecosystem === 'other') {
    return null;
  }

  if (ecosystem === 'npm') {
    return {
      file: 'package.json',
      code: isTransitive
        ? npmOverrides(coordinate, fixVersion)
        : `npm install ${coordinate}@${fixVersion}`,
    };
  }

  if (ecosystem === 'cocoapods') {
    return { file: 'Podfile', code: podfile(coordinate, fixVersion) };
  }

  return {
    file: 'app/build.gradle.kts',
    code: isTransitive
      ? gradleConstraint(coordinate, fixVersion, advisories)
      : gradleDirect(coordinate, fixVersion),
  };
}
