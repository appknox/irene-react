import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiPrivacyProject } from '@irene/api/services/privacy';

import { fileOptions } from '@/queries/file';
import { projectOptions } from '@/queries/project';

import { usePrivacyNavigation } from '../navigation';

import { RowActions } from './row-actions';

import {
  AnalysisStatusChip,
  ApplicationCell,
  LastScannedCell,
  PlatformCell,
} from './app-cells';

const column = createAkTableColumns<ApiPrivacyProject>();

/**
 * The platform the row's app was built for.
 *
 * The list endpoint names the project by id, so the row reads it itself. Every
 * row asking for its own project costs nothing after the first page: a project
 * never changes, so the cache answers for a row the reader has already seen.
 *
 * @param props.projectId - The project the row's app belongs to.
 */
function RowPlatform({ projectId }: Readonly<{ projectId: number }>) {
  const { data: project } = useQuery(projectOptions(projectId));

  return <PlatformCell platform={project?.platform} />;
}

/**
 * The row's app: its icon and name from the file, its package from the project.
 *
 * @param props.projectId - The project the row's app belongs to.
 * @param props.fileId - The most recent build of it.
 */
function RowApplication({
  projectId,
  fileId,
}: Readonly<{ projectId: number; fileId: number }>) {
  const { data: project, isPending: isProjectPending } = useQuery(projectOptions(projectId));
  const { data: file, isPending: isFilePending } = useQuery(fileOptions(fileId));

  return (
    <ApplicationCell
      name={file?.name}
      packageName={project?.package_name}
      iconUrl={file?.icon_url}
      isPending={isProjectPending || isFilePending}
    />
  );
}

const APP_LIST_COLUMNS = column.columns([
  column.display({
    id: 'platform',
    header: () => akMT('platform'),
    meta: { width: '70px', align: 'center' },
    cell: ({ row }) => <RowPlatform projectId={row.original.project} />,
  }),

  column.display({
    id: 'application',
    header: () => akMT('application'),
    meta: { width: '200px' },

    cell: ({ row }) => (
      <RowApplication projectId={row.original.project} fileId={row.original.latest_file} />
    ),
  }),

  column.accessor('last_scanned_on', {
    header: () => akMT('privacyModule.lastScannedOn'),
    meta: { width: '100px' },

    cell: ({ row }) => (
      <LastScannedCell scannedOn={row.original.last_scanned_on} isUnread={row.original.highlight} />
    ),
  }),

  column.accessor('latest_file_privacy_analysis_status', {
    header: () => akMT('status'),
    meta: { width: '200px', align: 'center' },

    cell: ({ row }) => (
      <AnalysisStatusChip status={row.original.latest_file_privacy_analysis_status} />
    ),
  }),

  column.display({
    id: 'actions',
    header: () => akMT('action'),
    meta: { width: '70px', align: 'center' },
    cell: ({ row }) => <RowActions privacyProject={row.original} />,
  }),
]);

interface AppListTableProps {
  privacyProjects: ApiPrivacyProject[];
  isPending: boolean;
}

/**
 * The apps the privacy module reports on, one row each.
 *
 * @param props.privacyProjects - The rows on the page being read.
 * @param props.isPending - Whether the page is still being read.
 */
export function AppListTable({ privacyProjects, isPending }: Readonly<AppListTableProps>) {
  const { openApp } = usePrivacyNavigation();

  if (isPending) {
    return <AppListTableSkeleton />;
  }

  return (
    <AkTable
      columns={APP_LIST_COLUMNS}
      data={privacyProjects}
      hoverable
      getRowId={(privacyProject) => String(privacyProject.id)}
      caption={akMT('privacyModule.title')}
      /* irene's own header weight, which is 600 where Tailwind's medium is 500. */
      className="bg-background [&_th]:font-semibold"
      onRowClick={
        openApp &&
        ((privacyProject, event) => {
          /*
            The row's own controls answer for themselves. Its menu is drawn elsewhere in the
            page but is still the row's child in React's tree, where its events travel.
          */
          if ((event.target as HTMLElement).closest('a, button, [data-slot="menu-content"]')) {
            return;
          }

          openApp(privacyProject.id);
        })
      }
      data-test-privacy-app-list-table
    />
  );
}

/** How many rows the placeholder stands at, which is the smallest page the list offers. */
const SKELETON_ROWS = 10;

const skeletonColumn = createAkTableColumns<{ row: number }>();

/*
  The real columns, each holding a placeholder shaped like what it will hold:
  the widths, the alignment and the header text are the table's own, so nothing
  moves when the rows arrive.
*/
const SKELETON_COLUMNS = skeletonColumn.columns([
  skeletonColumn.display({
    id: 'platform',
    header: () => akMT('platform'),
    meta: { width: '70px', align: 'center' },
    cell: () => <AkSkeleton variant="circular" className="mx-auto size-5.25" />,
  }),

  skeletonColumn.display({
    id: 'application',
    header: () => akMT('application'),
    meta: { width: '200px' },
    cell: () => <ApplicationCell isPending />,
  }),

  skeletonColumn.display({
    id: 'last-scanned',
    header: () => akMT('privacyModule.lastScannedOn'),
    meta: { width: '100px' },

    cell: () => (
      <div className="flex items-center gap-1.75">
        <AkSkeleton variant="circular" className="size-2.5 shrink-0" />

        <AkSkeleton variant="rounded" width="88px" height="14px" />
      </div>
    ),
  }),

  skeletonColumn.display({
    id: 'status',
    header: () => akMT('status'),
    meta: { width: '200px', align: 'center' },
    cell: () => <AkSkeleton variant="rounded" className="mx-auto h-5.5 w-22 rounded-xs" />,
  }),

  skeletonColumn.display({
    id: 'actions',
    header: () => akMT('action'),
    meta: { width: '70px', align: 'center' },
    cell: () => <AkSkeleton variant="circular" className="mx-auto size-7.75" />,
  }),
]);

const SKELETON_DATA = Array.from({ length: SKELETON_ROWS }, (_item, row) => ({ row }));

/**
 * The table while the page of rows is still being read.
 *
 * It is the table itself, so the header, the rules, the column widths and the
 * row heights are already where the rows will land.
 */
function AppListTableSkeleton() {
  return (
    <AkTable
      columns={SKELETON_COLUMNS}
      data={SKELETON_DATA}
      getRowId={({ row }) => String(row)}
      caption={akMT('privacyModule.title')}
      className="bg-background [&_th]:font-semibold"
      data-test-privacy-app-list-skeleton
    />
  );
}
