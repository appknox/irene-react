import type { SbomVersionRange, SbomVulnerabilityAuditVersion } from '@irene/api/services/sbom';

/** What the affected-versions table shows for one range; either side may be absent. */
export interface HumanizedVersionRange {
  affectedRange: string | null;
  fixedRange: string | null;
}

/** A bound counts as empty when it is missing, blank or "0", which is how the backend says "no bound". */
const isEmpty = (value?: string | null) =>
  value === null || value === undefined || !value.trim() || value.trim() === '0';

/**
 * Reads a version range as the words the affected-versions table shows.
 *
 * The backend stores an inclusive bound under `less_than_equal`, and irene
 * also reads `less_than_or_equal`, so both are read. The fix is the exclusive
 * bound, else the patched version.
 *
 * @param range - The range as the server stored it.
 * @returns The affected and fixed ranges, or `null` when the range names neither.
 */
export function humanizedVersionRange(range: SbomVersionRange): HumanizedVersionRange | null {
  const { version, less_than: lessThan, patched } = range;
  const lessThanOrEqual = range.less_than_or_equal ?? range.less_than_equal;

  let affectedRange: string | null = null;

  if (isEmpty(version)) {
    if (!isEmpty(lessThanOrEqual)) {
      affectedRange = `<= ${lessThanOrEqual}`;
    } else if (!isEmpty(lessThan)) {
      affectedRange = `< ${lessThan}`;
    }
  } else if (!isEmpty(lessThanOrEqual)) {
    affectedRange = `>= ${version}, <= ${lessThanOrEqual}`;
  } else if (!isEmpty(lessThan)) {
    affectedRange = `>= ${version}, < ${lessThan}`;
  } else {
    affectedRange = version;
  }

  // The exclusive bound is the fix, and the patched version stands in for it when there is none.
  const fixedRange = [lessThan, patched].find((bound) => !isEmpty(bound)) ?? null;

  return affectedRange === null && fixedRange === null ? null : { affectedRange, fixedRange };
}

/**
 * The rows of a vulnerability's affected-versions table.
 *
 * The service has already dropped duplicate entries and parsed each range, so
 * this only words the ranges; an entry whose range would not parse has none.
 *
 * @param versions - The audit's versions, as the service normalised them.
 */
export const parseVersions = (versions: SbomVulnerabilityAuditVersion[]) =>
  versions.map(({ version, versionRange }) => ({
    version,
    range: versionRange === null ? null : humanizedVersionRange(versionRange),
  }));
