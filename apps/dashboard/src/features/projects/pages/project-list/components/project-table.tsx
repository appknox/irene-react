import { useMemo, type ReactNode } from 'react';

import { DateTimeFormat, formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns, type AkTableColumn } from '@irene/ui/ak-table/helpers';
import { cn } from '@irene/ui/cn';
import type { ApiProject } from '@irene/api/services/project';

import type { ProjectColumn } from '@/features/projects/utils/columns';

import { ProjectActionsMenu } from './project-actions-menu';
import { NameCell } from './table-cells/name-cell';
import { PlatformCell } from './table-cells/platform-cell';
import { ScanStatusCell } from './table-cells/scan-status-cell';
import { SeverityCell } from './table-cells/severity-cell';
import { TagsCell } from './table-cells/tags-cell';
import { TextCell } from './table-cells/text-cell';

const column = createAkTableColumns<ApiProject>();

const TABLE_SURFACE = `
  bg-background [&_tbody_td]:bg-background
  [&_tbody_tr:hover_td]:bg-neutral-150
`;

/*
  The first column stays put while the rest scrolls under it, so a row can be
  told apart by its file once the name has gone off the left. The cells carry
  their own ground because a sticky cell is drawn over the ones it passes.
*/
const STICKY_FIRST_COLUMN = `
  [&_tbody_tr_td:first-child]:sticky [&_tbody_tr_td:first-child]:left-0
  [&_tbody_tr_td:first-child]:z-10 [&_tbody_tr_td:first-child]:bg-background
  [&_tbody_tr:hover_td:first-child]:bg-neutral-150
  [&_thead_tr_th:first-child]:sticky [&_thead_tr_th:first-child]:left-0
  [&_thead_tr_th:first-child]:z-20 [&_thead_tr_th:first-child]:bg-neutral-100
`;

// What the table draws: the chosen columns, in the order the reader put them.
const getVisibleColumns = (columns: ProjectColumn[]) =>
  columns.filter((entry) => entry.selected).sort((a, b) => a.order - b.order);

// What each column draws, by the field the preferences are keyed on.
const CELL_BY_FIELD: Record<string, (project: ApiProject) => ReactNode> = {
  'lastFile.id': (project) => <TextCell value={project.last_file?.id ?? ''} />,
  platform: (project) => <PlatformCell project={project} />,
  name: (project) => <NameCell project={project} />,
  packageName: (project) => <TextCell value={project.package_name} />,
  'lastFile.version': (project) => <TextCell value={project.last_file?.version ?? ''} />,
  'lastFile.versionCode': (project) => <TextCell value={project.last_file?.version_code ?? ''} />,
  severityLevel: (project) => <SeverityCell project={project} />,
  scanStatus: (project) => <ScanStatusCell project={project} />,
  'lastFile.createdOnDateTime': (project) => (
    <TextCell value={formatDateTime(project.last_file?.created_on, DateTimeFormat.llll)} />
  ),
  tags: (project) => <TagsCell project={project} />,
  action: (project) => <ProjectActionsMenu project={project} />,
};

interface ProjectTableProps {
  projects: ApiProject[];
  columns: ProjectColumn[];
  dimmed: boolean;
  onRowClick: (project: ApiProject) => void;
}

/**
 * The listing as a table, drawing the columns the reader chose, in their order.
 *
 * No column is given a width: the table lays out to its content and the whole
 * of it scrolls sideways, so a column holding a long package name takes the
 * room it needs instead of wrapping inside a share it was assigned.
 *
 * @param props.projects - The page on screen.
 * @param props.columns - Every column, selected or not; only the selected ones are drawn.
 * @param props.dimmed - Fades the page while the next one loads.
 * @param props.onRowClick - Called with the project whose row was acted on.
 */
export function ProjectTable({
  projects,
  columns,
  dimmed,
  onRowClick,
}: Readonly<ProjectTableProps>) {
  /*
    Rebuilding these makes the table build its column model again, which redraws
    every row. They are held so that a push changing one project's record leaves
    the other rows as they are.
  */
  const tableColumns: Array<AkTableColumn<ApiProject>> = useMemo(
    () =>
      getVisibleColumns(columns).map((entry) =>
        column.display({
          id: entry.field,
          header: () => akMT(entry.name),
          cell: ({ row }) => CELL_BY_FIELD[entry.field]?.(row.original) ?? null,
        })
      ),
    [columns]
  );

  return (
    <AkTable
      dense
      hoverable
      scrollIndicators
      columns={tableColumns}
      data={projects}
      getRowId={(project) => String(project.id)}
      caption={akMT('allProjects')}
      aria-busy={dimmed}
      wrapperClassName={cn(TABLE_SURFACE, STICKY_FIRST_COLUMN, dimmed && 'opacity-60')}
      onRowClick={onRowClick}
      data-test-project-list-table
    />
  );
}
