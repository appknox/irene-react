import type { SbomComponent } from '@irene/api/services/sbom';
import { cleanVersion } from '@/relations/sbom/component';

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

/**
 * The reference as a heading, its last part set apart: `maven::group : artifact`.
 *
 * The reference is `ecosystem::group:artifact`, sometimes with the version at
 * the end, which is left out. A component without a reference reads as its name.
 *
 * @param component - The component.
 */
export function displayCoordinate({
  bomRef,
  name,
  version,
}: Pick<SbomComponent, 'bomRef' | 'name' | 'version'>): string {
  if (!bomRef) {
    return name;
  }

  const shownVersion = cleanVersion(version);
  const lastColon = bomRef.lastIndexOf(':');
  const endsInVersion = shownVersion !== '' && bomRef.slice(lastColon + 1) === shownVersion;
  const reference = endsInVersion ? bomRef.slice(0, Math.max(lastColon, 0)) : bomRef;
  const split = reference.lastIndexOf(':');

  if (split === -1) {
    return reference;
  }

  let end = split;

  /* An empty group leaves the ecosystem's colons with nothing after them. */
  while (end > 0 && reference[end - 1] === ':') {
    end--;
  }

  return `${reference.slice(0, end)} : ${reference.slice(split + 1)}`;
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
