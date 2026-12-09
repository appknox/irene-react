import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { ApiRecentIssue } from '@irene/api/services/analytics';
import type { ApiVulnerability } from '@irene/api/services/vulnerability';
import type { IconName } from '@irene/ui/icons/sets';

/** One vulnerability as the ranking reads it: named, counted and described. */
interface DescribedIssue {
  count: number;
  name: string;
  scanTypes: string[];
}

/** One vulnerability in the ranking, by how many files carry it. */
export interface RankedIssue extends DescribedIssue {
  rank: number;
}

/** What each kind of scan is called, by the number the catalogue uses. */
const SCAN_TYPE_LABELS: Record<number, string> = {
  [ENUMS.VULNERABILITY_TYPE.STATIC]: akMT('static'),
  [ENUMS.VULNERABILITY_TYPE.DYNAMIC]: akMT('dynamic'),
  [ENUMS.VULNERABILITY_TYPE.MANUAL]: akMT('manual'),
  [ENUMS.VULNERABILITY_TYPE.API]: akMT('api'),
};

/**
 * Which icon stands for each kind of scan, by the name it is read under.
 *
 * The same icons the scan tiles at the top of the page carry, so a kind is
 * recognised by its mark wherever it appears: a code file for what is read out
 * of the build, a radar sweep for what is probed on a running app, a webhook
 * for what is driven over HTTP, and a person for what someone tests by hand. One colour across all of them:
 * the chip says which scanner found the issue, and four colours would read as
 * four meanings rather than one dimension.
 */
const SCAN_TYPE_ICONS: Record<string, IconName> = {
  [SCAN_TYPE_LABELS[ENUMS.VULNERABILITY_TYPE.STATIC]]: 'lucide:file-code-corner',
  [SCAN_TYPE_LABELS[ENUMS.VULNERABILITY_TYPE.DYNAMIC]]: 'lucide:radar',
  [SCAN_TYPE_LABELS[ENUMS.VULNERABILITY_TYPE.API]]: 'lucide:webhook',
  [SCAN_TYPE_LABELS[ENUMS.VULNERABILITY_TYPE.MANUAL]]: 'lucide:user-search',
};

/**
 * The icon a kind of scan is marked with.
 *
 * @param scanType - The kind, as it is read.
 * @returns Its icon, or a generic mark for a kind this build has no name for.
 */
export const getScanTypeIcon = (scanType: string): IconName =>
  SCAN_TYPE_ICONS[scanType] ?? 'lucide:scan-search';

/** The kinds of scan, in the order the catalogue numbers them. */
const SCAN_TYPES_IN_ORDER = [
  ENUMS.VULNERABILITY_TYPE.STATIC,
  ENUMS.VULNERABILITY_TYPE.DYNAMIC,
  ENUMS.VULNERABILITY_TYPE.API,
  ENUMS.VULNERABILITY_TYPE.MANUAL,
].map((type) => SCAN_TYPE_LABELS[type]);

/**
 * Names the vulnerabilities the analytics endpoint answers with ids alone.
 *
 * The catalogue is already in the session, so it is read rather than fetched
 * per issue. A vulnerability the catalogue does not carry keeps its id as its
 * name, which is visible rather than silently blank.
 *
 * @param issues - What the endpoint answered: ids and counts.
 * @param vulnerabilities - The catalogue, absent until it has loaded.
 * @returns One entry per issue, named and with the scans that find it.
 */
export function describeIssues(
  issues: ApiRecentIssue[],
  vulnerabilities?: ApiVulnerability[]
): DescribedIssue[] {
  return issues.map((issue) => {
    const vulnerability = vulnerabilities?.find(({ id }) => id === issue.vulnerability);

    return {
      count: issue.count,
      name: vulnerability?.name ?? String(issue.vulnerability),
      scanTypes: (vulnerability?.types ?? []).map((type) => SCAN_TYPE_LABELS[type] ?? String(type)),
    };
  });
}

/**
 * Numbers the issues in the order they are about to be read.
 *
 * Positional rather than absolute: a reader filtering to one kind of scan sees
 * 1, 2, 3 rather than the places those issues hold in the whole ranking.
 *
 * @param issues - The issues, already filtered and ordered.
 * @returns The issues, each with its place in what is shown.
 */
export function rankIssues(issues: DescribedIssue[]): RankedIssue[] {
  return issues.map((issue, index) => ({ ...issue, rank: index + 1 }));
}

/** How the ranking may be ordered. */
export type IssueOrder = 'files' | 'name';

/**
 * Orders the issues for reading.
 *
 * Commonest first by default. Ordered by name, two issues found in the same
 * number of files still fall out commonest first, so the order never depends
 * on which arrived from the server ahead of the other.
 *
 * @param issues - The issues, in any order.
 * @param order - What to order them by.
 * @returns A new array, ordered.
 */
export function sortIssues(issues: DescribedIssue[], order: IssueOrder): DescribedIssue[] {
  const commonestFirst = (one: DescribedIssue, other: DescribedIssue) => other.count - one.count;

  return [...issues].sort((one, other) =>
    order === 'name'
      ? one.name.localeCompare(other.name) || commonestFirst(one, other)
      : commonestFirst(one, other)
  );
}

/**
 * Keeps only the issues one kind of scan finds.
 *
 * @param issues - The issues, named and counted.
 * @param scanType - The kind to keep, absent to keep every issue.
 * @returns The issues that kind finds, or all of them.
 */
export const filterByScanType = (issues: DescribedIssue[], scanType?: string) =>
  scanType ? issues.filter((issue) => issue.scanTypes.includes(scanType)) : issues;

/**
 * How many issues each kind of scan finds.
 *
 * Counted over the whole ranking rather than what is on screen, so a filter
 * never rewrites the number on the control that would undo it. A kind no issue
 * comes from is left out rather than offered as a filter that empties the list.
 *
 * @param issues - The issues, named and counted.
 * @returns One entry per kind of scan that finds something, in catalogue order.
 */
export function countByScanType(issues: DescribedIssue[]) {
  return SCAN_TYPES_IN_ORDER.map((scanType) => ({
    scanType,
    count: issues.filter((issue) => issue.scanTypes.includes(scanType)).length,
  })).filter((entry) => entry.count > 0);
}

/**
 * How long the longest bar in the ranking is, which every other bar is drawn against.
 *
 * @param issues - The issues, named and counted.
 * @returns The largest count, or zero where there is nothing to draw.
 */
export const getLargestCount = (issues: DescribedIssue[]) =>
  issues.reduce((largest, issue) => Math.max(largest, issue.count), 0);

/**
 * The columns a row sits on.
 *
 * Narrow screens drop the kind of scan and the bar: the rank, the name and the
 * count are what the ranking is, and the rest is how it is read at a glance.
 */
export const ROW_GRID = `grid items-center gap-4
  [grid-template-columns:28px_minmax(0,1.2fr)_112px_minmax(120px,1fr)_72px]
  max-lg:[grid-template-columns:24px_minmax(0,1fr)_72px]`;
