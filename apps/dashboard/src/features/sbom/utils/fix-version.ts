const VERSION_SEGMENT = /\d+|[a-z]+/gi;
const isNumber = (segment: string) => /^\d+$/.test(segment);

/** A missing segment counts as 0, and a word such as `rc` is lower than any number. */
function compareSegment(left = '0', right = '0') {
  if (isNumber(left) !== isNumber(right)) {
    return isNumber(left) ? 1 : -1;
  }

  return Math.sign(isNumber(left) ? Number(left) - Number(right) : left.localeCompare(right));
}

/**
 * Orders two versions: 1, 0 or -1.
 *
 * `semver` cannot do this, because Maven versions often have a fourth segment
 * (`2.12.7.1`), which it refuses.
 */
export function compareVersions(left?: string | null, right?: string | null): number {
  const a = (left ?? '').match(VERSION_SEGMENT) ?? [];
  const b = (right ?? '').match(VERSION_SEGMENT) ?? [];

  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const order = compareSegment(a[index], b[index]);

    if (order !== 0) {
      return order;
    }
  }

  return 0;
}

/** The highest of the versions, `null` when there is none. */
export const highestVersion = (versions: (string | null)[]) =>
  versions.reduce<string | null>(
    (best, version) => (version && (!best || compareVersions(version, best) > 0) ? version : best),
    null
  );

/**
 * The fix to offer. An advisory may list one per release line, so it is the
 * lowest above the current version; `null` when every one is a downgrade.
 *
 * @param fixes - The first unaffected version of each range.
 * @param current - The version in use, when it is known.
 */
export function applicableFixVersion(fixes: string[], current: string | null) {
  if (!current) {
    return highestVersion(fixes);
  }

  return fixes.filter((fix) => compareVersions(fix, current) > 0).sort(compareVersions)[0] ?? null;
}

const FLAVOURS = ['jre', 'android'];

const flavourOf = (version: string | null) =>
  FLAVOURS.find((flavour) => version?.endsWith(`-${flavour}`));

/**
 * The fix in the flavour in use. Guava ships `-jre` and `-android` builds of
 * each version, and an upgrade must not swap one for the other.
 *
 * @param fix - The fix the advisory names.
 * @param current - The version in use.
 */
export function matchFlavour(fix: string | null, current: string | null) {
  const installed = flavourOf(current);
  const advised = flavourOf(fix);

  // Equal flavours would come out unchanged anyway.
  if (!fix || !installed || !advised || installed === advised) {
    return fix;
  }

  return `${fix.slice(0, -advised.length)}${installed}`;
}

/** The `major.minor` both versions share, `null` when the fix is more than a patch away. */
export function patchLine(current: string | null, fix: string | null) {
  const from = (current ?? '').split('.');
  const to = (fix ?? '').split('.');

  if (from.length < 2 || to.length < 2 || from[0] !== to[0] || from[1] !== to[1]) {
    return null;
  }

  return `${to[0]}.${to[1]}`;
}

/** The one version that fixes the most, and how many of the vulnerabilities it fixes. */
export const upgradeCoverage = (fixes: (string | null)[]) => ({
  version: highestVersion(fixes),
  fixedCount: fixes.filter(Boolean).length,
  total: fixes.length,
});
