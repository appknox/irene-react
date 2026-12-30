import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import type { SbomFile, SbomProject } from '@irene/api/services/sbom';

import {
  appsListParams,
  SBOM_PAGE_SIZES,
  SBOM_SEARCH_DEBOUNCE_MS,
  type AppsParams,
} from '@/features/sbom/utils/list-params';

import { SbomScanReportDrawer } from '@/features/sbom/components/scan-report-drawer';
import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { useListAnswer } from '@/features/sbom/hooks/use-list-answer';
import { sbomProjectsQuery } from '@/features/sbom/queries/sbom';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { latestScanId, useSbomScanListUpdates } from '@/relations/sbom';

import { SbomAppsHeader } from './apps-header';
import { SbomAppsTable } from './apps-table';
import { SbomNoScanModal } from './no-scan-modal';

/** Props for the `SbomAppsPage` component. */
interface SbomAppsPageProps {
  /** What the list is narrowed to and the page it is on, as the host keeps them. */
  params: AppsParams;
  /** Called with the params the user changed the list to; the host writes them to its address. */
  onParamsChange: (next: AppsParams) => void;
}

/**
 * The apps with an SBOM: a platform filter, a package-name search, a table of
 * their latest scans and its pages.
 *
 * Every change of filter, search or page size goes back to the first page.
 * Typing in the search waits for 500 ms of quiet before it is handed to the
 * host. A row opens its latest scan, or says the app was never scanned.
 *
 * @param props.params - The list's limit, offset, search and platform.
 * @param props.onParamsChange - Called with the params after a change.
 */
export function SbomAppsPage({ params, onParamsChange }: Readonly<SbomAppsPageProps>) {
  const navigation = useSbomNavigation();

  /* The row whose report is open, and whether the never-initiated notice is up. */
  const [reportFor, setReportFor] = useState<{ file: SbomFile; project: SbomProject } | null>(null);
  const [isNoScanOpen, setIsNoScanOpen] = useState(false);

  /* The box holds what is typed; the host takes it once the typing stops. */
  const [query, setQuery] = useState(params.query);
  const [shownQuery, setShownQuery] = useState(params.query);
  const searchTerm = useDebouncedValue(query, SBOM_SEARCH_DEBOUNCE_MS);

  /* The box follows a search the address changes by itself, such as on going back. */
  if (shownQuery !== params.query) {
    setShownQuery(params.query);
    setQuery(params.query);
  }

  /*
    Written once the typed text has settled. A box that already matches the
    address has nothing to write, and one still settling is not the text typed.
  */
  useEffect(() => {
    if (searchTerm === query && query !== params.query) {
      onParamsChange({ ...params, query, offset: 0 });
    }
  }, [searchTerm, query, params, onParamsChange]);

  const projects = useQuery(sbomProjectsQuery(appsListParams(params)));

  const { total, isRefused } = useListAnswer(
    projects,
    JSON.stringify([params.query, params.platform])
  );

  useSbomScanListUpdates();

  const openReport = useCallback((project: SbomProject) => {
    if (project.latestSbFile) {
      setReportFor({ file: project.latestSbFile, project });
    }
  }, []);

  const openProject = (project: SbomProject) => {
    const fileId = latestScanId(project);

    if (fileId) {
      navigation.open({ page: 'scanDetails', projectId: project.id, fileId });
    } else {
      setIsNoScanOpen(true);
    }
  };

  /* One handler for both: the bar reports the page it wants, however the reader asked for it. */
  const openPage = ({ limit, offset }: { limit: number; offset: number }) =>
    onParamsChange({ ...params, limit, offset });

  /* Drawn while the first answer and every later page or filter is read, as the list is replaced. */
  const isLoading = projects.isPending || projects.isPlaceholderData;

  return (
    <div className="flex w-full flex-col pt-3.5" data-test-sbom-apps-page>
      {/* The list starts the trail again and draws none; rendered so landing here records that. */}
      <AkRouteBreadcrumbs />

      <SbomAppsHeader
        query={query}
        platform={params.platform}
        onQueryChange={setQuery}
        onQueryClear={() => {
          setQuery('');
          onParamsChange({ ...params, query: '', offset: 0 });
        }}
        onPlatformChange={(platform) => onParamsChange({ ...params, platform, offset: 0 })}
      />

      <SbomAppsTable
        projects={projects.data?.items ?? []}
        isPending={isLoading}
        isRefused={isRefused}
        onViewReport={openReport}
        onOpenProject={openProject}
      />

      {!isLoading && total > 0 && (
        <AkPagination
          totalItems={total}
          limit={params.limit}
          offset={params.offset}
          itemPerPageOptions={SBOM_PAGE_SIZES}
          onPageChange={openPage}
          onItemPerPageChange={({ limit }) => onParamsChange({ ...params, limit, offset: 0 })}
          tableItemLabel={akMT('apps')}
          perPageLabel={akMT('recordPerPage')}
        />
      )}

      <SbomScanReportDrawer
        file={reportFor?.file ?? null}
        project={reportFor?.project}
        showAppDetails
        onClose={() => setReportFor(null)}
      />

      {isNoScanOpen && <SbomNoScanModal onClose={() => setIsNoScanOpen(false)} />}
    </div>
  );
}
