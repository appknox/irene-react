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
import { sbomProjectNeedsApp, useSbomProject } from '@/relations/sbom';

import { SbomAppsRowActions } from './row-actions';

const column = createAkTableColumns<SbomProject>();

/** The app a row is about, read only where the SBOM project leaves a field out. */
const useRowApp = (project: SbomProject) =>
  useSbomProject(project, { app: sbomProjectNeedsApp(project) }).app;

function PlatformCell({ project }: Readonly<{ project: SbomProject }>) {
  const app = useRowApp(project);

  return <SbomAppPlatform platform={project.platform ?? app?.platform} />;
}

/**
 * The app's logo, its package name with a clock where its latest scan is stale,
 * and the name of its latest file.
 */
function ApplicationCell({ project }: Readonly<{ project: SbomProject }>) {
  const app = useRowApp(project);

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
              <span className="flex" data-test-sbom-apps-stale-icon>
                <AkIcon name="mdi:clock-alert-outline" className="size-4.5 text-warning" />
              </span>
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
function LastAnalysedCell({ project }: Readonly<{ project: SbomProject }>) {
  const completedOn = formatDateTime(project.latestSbFile?.completedAt, 'dayMonthYear');

  return <AkTypography data-test-sbom-apps-last-analysed-on>{completedOn || '-'}</AkTypography>;
}

/** Props for the `SbomAppsTable` component. */
interface SbomAppsTableProps {
  projects: SbomProject[];
  isPending: boolean;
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
 * @param props.onViewReport - Called with the app whose report was asked for.
 * @param props.onOpenProject - Called with the app whose row was opened.
 */
export function SbomAppsTable({
  projects,
  isPending,
  onViewReport,
  onOpenProject,
}: Readonly<SbomAppsTableProps>) {
  /*
    irene's widths, with the 100px its table gives a column that sets none. They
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
          cell: ({ row }) => <PlatformCell project={row.original} />,
        }),

        column.display({
          id: 'application',
          header: () => akMT('sbomModule.applicationName'),
          meta: { width: '200px' },
          cell: ({ row }) => <ApplicationCell project={row.original} />,
        }),

        column.display({
          id: 'last-analysed-on',
          header: () => akMT('sbomModule.lastSbomAnalysisOn'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <LastAnalysedCell project={row.original} />,
        }),

        column.display({
          id: 'status',
          header: () => akMT('status'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <SbomScanStatus file={row.original.latestSbFile} />,
        }),

        column.display({
          id: 'action',
          header: () => akMT('action'),
          meta: { width: '40px', align: 'center' },
          cell: ({ row }) => (
            <SbomAppsRowActions project={row.original} onViewReport={onViewReport} />
          ),
        }),
      ]),
    [onViewReport]
  );

  return (
    <SbomListState
      isEmpty={!isPending && projects.length === 0}
      isPending={isPending}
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
