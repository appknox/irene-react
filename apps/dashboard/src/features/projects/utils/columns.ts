import type { MessageId } from '@irene/translations/messages';

/**
 * One column of the project table, as the reader may have rearranged it.
 *
 * `order` is where the column sits now and `defaultOrder` where it started, so
 * reset compares the two rather than rebuilding the list. `isFixed` marks a
 * column that is pinned and cannot be moved or hidden; `isHideable` marks one
 * that can be hidden but can still be moved.
 */
export interface ProjectColumn {
  name: MessageId;
  field: string;
  selected: boolean;
  order: number;
  defaultOrder: number;
  default?: boolean;
  width?: number;
  minWidth?: number;
  isHideable?: boolean;
  isFixed?: 'left' | 'right';
}

/** A column as it is declared, before it is given a place in the order. */
type DeclaredColumn = Omit<ProjectColumn, 'order' | 'defaultOrder'>;

/* Declared in the order the table opens in. The field names are the keys the preferences are stored under. */
const DECLARED_COLUMNS: DeclaredColumn[] = [
  {
    name: 'fileID',
    field: 'lastFile.id',
    selected: true,
    default: true,
    isHideable: false,
    width: 80,
    isFixed: 'left',
  },
  {
    name: 'platform',
    field: 'platform',
    selected: true,
    default: true,
    isHideable: false,
    width: 80,
  },
  { name: 'name', field: 'name', selected: true, default: true, isHideable: false, width: 200 },
  { name: 'packageName', field: 'packageName', selected: true, default: true, isHideable: true },
  { name: 'version', field: 'lastFile.version', selected: true, default: true, isHideable: true },
  {
    name: 'versionCodeTitleCase',
    field: 'lastFile.versionCode',
    selected: false,
    default: false,
    minWidth: 150,
    isHideable: true,
  },
  {
    name: 'severityLevel',
    field: 'severityLevel',
    selected: true,
    default: true,
    width: 400,
    isHideable: true,
  },
  {
    name: 'scanStatus',
    field: 'scanStatus',
    selected: true,
    default: true,
    width: 200,
    isHideable: true,
  },
  {
    name: 'createdOn',
    field: 'lastFile.createdOnDateTime',
    selected: false,
    default: false,
    isHideable: true,
  },
  { name: 'tags', field: 'tags', selected: false, default: false, isHideable: true },
  { name: 'action', field: 'action', selected: true, default: true, isHideable: false, width: 80 },
];

/** The table as it opens for a reader who has never changed it. */
export const DEFAULT_PROJECT_COLUMNS: ProjectColumn[] = DECLARED_COLUMNS.map((column, index) => ({
  ...column,
  order: index,
  defaultOrder: index,
}));
