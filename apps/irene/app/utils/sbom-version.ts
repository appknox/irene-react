import * as semver from 'semver';

const TWO_PART_VERSION = /^\d+\.\d+(?=$|[-+])/;

/** `1.30` becomes `1.30.0`; anything else semver rejects stays unusable. */
function parseVersion(version?: string | null) {
  const text = version ?? '';

  return (
    semver.parse(text) ?? semver.parse(text.replace(TWO_PART_VERSION, '$&.0'))
  );
}

/** Dates, hashes and four-segment versions cannot be compared, so they are never outdated. */
export function isOutdatedVersion(
  version?: string | null,
  latest?: string | null
): boolean {
  const validVersion = semver.valid(version);
  const validLatest = semver.valid(latest);

  if (validVersion && validLatest) {
    return semver.lt(validVersion, validLatest);
  }

  const current = parseVersion(version);
  const newest = parseVersion(latest);

  // A suffix such as `-jre` is not a pre-release, so only the numbers are compared.
  return Boolean(current && newest && current.compareMain(newest) < 0);
}
