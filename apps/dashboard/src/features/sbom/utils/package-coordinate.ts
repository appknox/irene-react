/** The package managers the screens have instructions for; `other` gets a general one. */
export type SbomEcosystem = 'maven' | 'npm' | 'cocoapods' | 'other';

const SUPPORTED = ['maven', 'npm', 'cocoapods'] as const;

/** The ecosystem a reference names before its `::`. */
export function ecosystemOf(bomRef?: string | null): SbomEcosystem {
  const prefix = (bomRef ?? '').split('::')[0]?.toLowerCase();

  return SUPPORTED.find((ecosystem) => ecosystem === prefix) ?? 'other';
}

/** The reference without its ecosystem: `maven::xerces:xercesimpl` is `xerces:xercesimpl`. */
export function coordinateOf(bomRef?: string | null): string {
  const reference = bomRef ?? '';
  const separator = reference.indexOf('::');

  return separator === -1 ? reference : reference.slice(separator + 2);
}

/** The parent as its ecosystem writes it: the server sends `group/name`, and Maven uses a colon. */
export function parentCoordinate(via: string | null, ecosystem: SbomEcosystem) {
  if (!via) {
    return null;
  }

  return ecosystem === 'maven' ? via.replace('/', ':') : via;
}

/** The group of a `group:artifact` coordinate, `null` for any other. */
export function mavenGroup(coordinate: string) {
  const [group, artifact] = coordinate.split(':');

  return group && artifact ? group : null;
}

/** The page of a version on Maven Central, `null` when the coordinate is not `group:artifact`. */
export function mavenCentralUrl(coordinate: string, version: string | null) {
  const [group, artifact, ...rest] = coordinate.split(':');

  if (!group || !artifact || rest.length > 0 || !version) {
    return null;
  }

  return [
    'https://central.sonatype.com/artifact',
    ...[group, artifact, version].map(encodeURIComponent),
  ].join('/');
}

/** What a build file calls an artifact it takes from the version catalog. */
export const catalogAlias = (artifact: string) => `libs.${artifact.replaceAll(/[-_]/g, '.')}`;
