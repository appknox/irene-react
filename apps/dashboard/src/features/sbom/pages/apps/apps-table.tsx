import { useMemo } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import OrgNamespaceEmpty from '@irene/ui/svgs/org-namespace-empty.svg?react';
import type { SbomProject } from '@irene/api/services/sbom';

import { SbomAppLogo } from '@/features/sbom/components/app-logo';
import { SbomAppPlatform } from '@/features/sbom/components/app-platform';
import { SbomListState } from '@/features/sbom/components/list-state';
import { SbomScanStatus } from '@/features/sbom/components/scan-status';
import { isLatestScanUnread, sbomProjectNeedsApp, useSbomProject } from '@/relations/sbom';

import { SbomAppsRowActions } from './row-actions';

const column = createAkTableColumns<SbomProject>();

/**
 * A row's app and latest scan, each read only where the list leaves it out: the
 * app for a missing field, the scan for a server that sends its id alone.
 */
function useRow(listed: SbomProject) {
  const { project = listed, app } = useSbomProject(listed, {
    app: sbomProjectNeedsApp(listed),
    latestScan: true,
  });

  return { project, app };
}

/** Props of every cell: the app as the list answered it. */
type CellProps = Readonly<{ listed: SbomProject }>;

function PlatformCell({ listed }: CellProps) {
  const { project, app } = useRow(listed);

  return <SbomAppPlatform platform={project.platform ?? app?.platform} />;
}

/**
 * The app's logo, its package name with a clock where its latest scan is stale,
 * and the name of its latest file.
 */
function ApplicationCell({ listed }: CellProps) {
  const { project, app } = useRow(listed);

  const packageName = project.packageName ?? app?.package_name;
  const name = project.latestFileName ?? app?.last_file?.name;

  return (
    <div className="flex items-center gap-2.75">
      <SbomAppLogo project={project} lastFile={app?.last_file} />

      <div className="flex max-w-[calc(100%-51px)] flex-col gap-1">
        <div className="flex items-center gap-1">
          <AkTypography
            noWrap
            title={packageName}
            className="w-full"
            data-test-sbom-apps-package-name
          >
            {packageName}
          </AkTypography>

          {project.latestSbFile?.isStale && (
            <AkTooltip title={akMT('sbomModule.staleFileTooltip')} arrow side="bottom">
              <button
                type="button"
                aria-label={akMT('sbomModule.staleFileTooltip')}
                className="flex"
                data-test-sbom-apps-stale-icon
              >
                <AkIcon name="mdi:clock-alert-outline" className="size-4.5 text-warning" />
              </button>
            </AkTooltip>
          )}
        </div>

        <AkTypography tag="span" color="textSecondary" data-test-sbom-apps-name>
          {name}
        </AkTypography>
      </div>
    </div>
  );
}

/** The latest scan's completion date, or a dash while the app has no completed scan to date. */
function LastAnalysedCell({ listed }: CellProps) {
  const { project } = useRow(listed);
  const completedOn = formatDateTime(project.latestSbFile?.completedAt, 'dayMonthYear');

  return <AkTypography data-test-sbom-apps-last-analysed-on>{completedOn || '-'}</AkTypography>;
}

function StatusCell({ listed }: CellProps) {
  const { project } = useRow(listed);

  return <SbomScanStatus file={project.latestSbFile} isUnread={isLatestScanUnread(project)} />;
}

/** The row's menu, which is given the latest scan once it is read, for its report. */
function ActionCell({
  listed,
  onViewReport,
}: CellProps & Readonly<{ onViewReport: (project: SbomProject) => void }>) {
  const { project } = useRow(listed);

  return <SbomAppsRowActions project={project} onViewReport={onViewReport} />;
}

/** Props for the `SbomAppsTable` component. */
interface SbomAppsTableProps {
  projects: SbomProject[];
  isPending: boolean;
  /** Whether the server refused the page. */
  isRefused: boolean;
  onViewReport: (project: SbomProject) => void;
  onOpenProject: (project: SbomProject) => void;
}

/**
 * The apps with an SBOM, one row each, or the skeleton and the empty state
 * that stand in for them.
 *
 * A row opens its app's latest scan; its own controls and its menu answer for
 * themselves.
 *
 * @param props.projects - The page of apps.
 * @param props.isPending - Whether the page is being read.
 * @param props.isRefused - Whether the server refused the page.
 * @param props.onViewReport - Called with the app whose report was asked for.
 * @param props.onOpenProject - Called with the app whose row was opened.
 */
export function SbomAppsTable({
  projects,
  isPending,
  isRefused,
  onViewReport,
  onOpenProject,
}: Readonly<SbomAppsTableProps>) {
  /*
    A column with no width of its own is given 100px. The widths
    add up to less than the table, which shares the rest out in proportion, so
    every column needs one: a column without would take all of it.
  */
  const columns = useMemo(
    () =>
      column.columns([
        column.display({
          id: 'platform',
          header: () => akMT('platform'),
          meta: { width: '40px' },
          cell: ({ row }) => <PlatformCell listed={row.original} />,
        }),

        column.display({
          id: 'application',
          header: () => akMT('sbomModule.applicationName'),
          meta: { width: '200px' },
          cell: ({ row }) => <ApplicationCell listed={row.original} />,
        }),

        column.display({
          id: 'last-analysed-on',
          header: () => akMT('sbomModule.lastSbomAnalysisOn'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <LastAnalysedCell listed={row.original} />,
        }),

        column.display({
          id: 'status',
          header: () => akMT('status'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <StatusCell listed={row.original} />,
        }),

        column.display({
          id: 'action',
          header: () => akMT('action'),
          meta: { width: '40px', align: 'center' },
          cell: ({ row }) => <ActionCell listed={row.original} onViewReport={onViewReport} />,
        }),
      ]),
    [onViewReport]
  );

  return (
    <SbomListState
      isEmpty={!isPending && projects.length === 0}
      isPending={isPending}
      isRefused={isRefused}
      emptyTitle={akMT('sbomModule.sbomAppEmptyText.title')}
      emptyDescription={akMT('sbomModule.sbomAppEmptyText.description')}
      illustration={<OrgNamespaceEmpty aria-hidden data-test-sbom-apps-empty-svg />}
      skeletonColumns={columns}
    >
      <AkTable
        columns={columns}
        data={projects}
        hoverable
        getRowId={(project) => project.id}
        caption={akMT('sbomModule.sbomAppTitle')}
        wrapperClassName="bg-background"
        onRowClick={(project, event) => {
          /* The row's menu is drawn in a portal but is still its child in React's tree, where its events travel. */
          if ((event.target as HTMLElement).closest('a, button, [data-slot="menu-content"]')) {
            return;
          }

          onOpenProject(project);
        }}
        data-test-sbom-apps-table
      />
    </SbomListState>
  );
}
