import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { FILTER_ALL } from '@/features/projects/pages/project-list/list-params';

/** One choice in a filter or sort dropdown. */
export interface ProjectFilterOption<TValue> {
  label: string;
  value: TValue;
}

/** The six orders the listing can be read in, newest upload first by default. */
export const sortOptions = (): Array<ProjectFilterOption<string>> => [
  { label: `${akMT('dateUpdated')}${akMT('mostRecent')}`, value: '-last_file_created_on' },
  { label: `${akMT('dateUpdated')}${akMT('leastRecent')}`, value: 'last_file_created_on' },
  { label: `${akMT('dateCreated')}${akMT('mostRecent')}`, value: '-id' },
  { label: `${akMT('dateCreated')}${akMT('leastRecent')}`, value: 'id' },
  { label: `${akMT('packageName')} (Z -> A)`, value: '-package_name' },
  { label: `${akMT('packageName')} (A -> Z)`, value: 'package_name' },
];

/** The platforms a project can be filtered to. */
export const platformOptions = (): Array<ProjectFilterOption<number>> => [
  { label: akMT('all'), value: FILTER_ALL },
  { label: akMT('android'), value: ENUMS.PLATFORM.ANDROID },
  { label: akMT('iOS'), value: ENUMS.PLATFORM.IOS },
];

/**
 * The scan types a project can be filtered to.
 *
 * @param manualScanAvailable - Whether the organization has bought penetration testing, which is the only way that filter is offered.
 */
export const scanTypeOptions = (
  manualScanAvailable: boolean
): Array<ProjectFilterOption<number>> => [
  { label: akMT('all'), value: FILTER_ALL },
  { label: akMT('static'), value: ENUMS.SCAN_TYPE_FILTER.STATIC_SCAN },
  { label: akMT('dynamic'), value: ENUMS.SCAN_TYPE_FILTER.DYNAMIC_SCAN },
  { label: akMT('api'), value: ENUMS.SCAN_TYPE_FILTER.API_SCAN },
  ...(manualScanAvailable
    ? [{ label: akMT('manual'), value: ENUMS.SCAN_TYPE_FILTER.MANUAL_SCAN }]
    : []),
];
