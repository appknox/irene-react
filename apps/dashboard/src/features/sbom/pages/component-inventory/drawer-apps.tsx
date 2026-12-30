import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import EmptyLoadingList from '@irene/ui/svgs/empty-loading-list.svg?react';
import type { SbomProject } from '@irene/api/services/sbom';

import { SbomAppLogo } from '@/features/sbom/components/app-logo';
import { SbomListState } from '@/features/sbom/components/list-state';
import { sbomInventoryProjectsQuery } from '@/features/sbom/queries/sbom';
import { SBOM_PAGE_SIZES } from '@/features/sbom/utils/list-params';
import { dependencyTypeLabel, lastAnalysedAt, useSbomProject } from '@/relations/sbom';

import { useListAnswer } from './use-list-answer';

const column = createAkTableColumns<SbomProject>();

/** The app's icon. Its project is read only for a row without one, for the icon of its last file. */
function AppIcon({ app }: Readonly<{ app: SbomProject }>) {
  const isIconMissing = (app.iconUrl ?? app.latestFileIconUrl) === null;
  const { app: project } = useSbomProject(app, { app: isIconMissing });

  return <SbomAppLogo project={app} lastFile={project?.last_file} />;
}

/* irene's table gives every column that sets no width 100px, so the four are of one width. */
const columns = column.columns([
  column.display({
    id: 'app',
    header: () => akMT('appName'),
    meta: { width: '100px' },
    cell: ({ row: { original: app } }) => (
      <div className="flex items-center gap-2.75">
        <AppIcon app={app} />

        <AkTypography noWrap title={app.name}>
          {app.name}
        </AkTypography>
      </div>
    ),
  }),

  column.display({
    id: 'namespace',
    header: () => akMT('namespace'),
    meta: { width: '100px' },
    cell: ({ row: { original: app } }) => (
      <AkTypography noWrap color="textSecondary" title={app.packageName}>
        {app.packageName}
      </AkTypography>
    ),
  }),

  column.display({
    id: 'dependency-type',
    header: () => akMT('sbomModule.dependencyType'),
    meta: { width: '100px' },
    cell: ({ row }) => <AkTypography>{dependencyTypeLabel(row.original)}</AkTypography>,
  }),

  column.display({
    id: 'last-analysed-on',
    header: () => akMT('sbomModule.lastSbomAnalysisOn'),
    meta: { width: '100px', align: 'center' },
    cell: ({ row }) => (
      <AkTypography>
        {formatDateTime(lastAnalysedAt(row.original), 'dayMonthYear') || '-'}
      </AkTypography>
    ),
  }),
]);

/** Props for the `SbomInventoryDrawerApps` component. */
interface SbomInventoryDrawerAppsProps {
  componentId: string;
  /** How many apps are listed at a time; the drawer keeps it from one component to the next. */
  limit: number;
  onLimitChange: (limit: number) => void;
  /** Called with the app whose row was opened, and whether the row is one of the history. */
  onOpenApp: (app: SbomProject, hasHistory: boolean) => void;
}

/**
 * The apps that hold a component, or with the history ticked every past scan
 * that held it. A row opens the component inside its app.
 *
 * It starts without the history, on the first page, and reads the apps afresh,
 * so the drawer mounts one for each opening.
 *
 * @param props.componentId - The inventory component.
 * @param props.limit - The page size.
 * @param props.onLimitChange - Called with the page size chosen.
 * @param props.onOpenApp - Called with the app whose row was opened.
 */
export function SbomInventoryDrawerApps({
  componentId,
  limit,
  onLimitChange,
  onOpenApp,
}: Readonly<SbomInventoryDrawerAppsProps>) {
  const historyId = useId();
  const [offset, setOffset] = useState(0);
  const [hasHistory, setHasHistory] = useState(false);

  const apps = useQuery({
    ...sbomInventoryProjectsQuery(componentId, { limit, offset, history: hasHistory }),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { total, isRefused } = useListAnswer(apps, hasHistory ? 'history' : 'latest');

  /* What an earlier opening left in the cache is not shown while it is read again. */
  const isLoading = !apps.isFetchedAfterMount || apps.isPlaceholderData;

  const openPage = (page: { limit: number; offset: number }) => {
    onLimitChange(page.limit);
    setOffset(page.offset);
  };

  return (
    <div className="flex flex-col">
      <div className="flex w-full items-center justify-between px-5.25 pt-5.25">
        <AkTypography color="textSecondary">
          {akMT('sbomModule.componentInventory.appsTitle')}
        </AkTypography>

        <div className="flex items-center gap-1.75">
          <label htmlFor={historyId} className="cursor-pointer">
            <AkTypography tag="span" color="textSecondary">
              {akMT('sbomModule.componentInventory.showHistory')}
            </AkTypography>
          </label>

          <AkCheckbox
            id={historyId}
            color="primary"
            checked={hasHistory}
            onCheckedChange={(checked) => {
              setHasHistory(checked === true);
              setOffset(0);
            }}
            data-test-sbom-inventory-history
          />
        </div>
      </div>

      <div className="p-5.25">
        <SbomListState
          isEmpty={total === 0 || isRefused}
          isPending={isLoading}
          emptyTitle={
            isRefused
              ? akMT('errorCouldNotLoadData')
              : akMT('sbomModule.componentInventory.noAppsFound')
          }
          emptyTitleVariant="body1"
          emptyTextClassName="mt-0 text-foreground-muted"
          illustration={<EmptyLoadingList aria-hidden className="h-15 w-auto" />}
          height="120px"
          loadingIllustrationHeight="60px"
        >
          <AkTable
            columns={columns}
            data={apps.data?.items ?? []}
            hoverable
            /* An app is listed once for each of its past scans, so its id does not tell rows apart. */
            getRowId={(app, index) => `${app.id}-${index}`}
            caption={akMT('apps')}
            onRowClick={(app) => onOpenApp(app, hasHistory)}
            data-test-sbom-inventory-apps-table
          />
        </SbomListState>

        {!isLoading && total > 0 && (
          <AkPagination
            totalItems={total}
            limit={limit}
            offset={offset}
            itemPerPageOptions={SBOM_PAGE_SIZES}
            onPageChange={openPage}
            onItemPerPageChange={(page) => openPage({ limit: page.limit, offset: 0 })}
            tableItemLabel={akMT('apps')}
            perPageLabel={akMT('recordPerPage')}
          />
        )}
      </div>
    </div>
  );
}
