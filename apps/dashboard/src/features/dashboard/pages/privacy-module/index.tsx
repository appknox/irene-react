import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import PrivacyUploadIllustration from '@irene/ui/svgs/privacy-upload.svg?react';
import ProjectListEmptyIllustration from '@irene/ui/svgs/project-list-empty.svg?react';
import type { ApiPrivacyProject } from '@irene/api/services/privacy';
import type { AkPaginationPage } from '@irene/ui/ak-pagination/helpers';

import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { privacyProjectsOptions } from '@/queries/privacy';

import {
  ALL_PLATFORMS,
  DEFAULT_PRIVACY_APP_LIST_PARAMS,
  PAGE_SIZES,
  type PrivacyAppListParams,
} from './utils/list-params';

import { AppListHeader } from './components/app-list-header';
import { AppListTable } from './components/app-list-table';
import { PrivacyStatus } from './components/privacy-status';
import { ReportDrawer } from './components/report-drawer';
import { SettingsDrawer } from './components/settings-drawer';
import { PrivacyNavigationContext, type PrivacyNavigation } from './contexts/navigation-context';
import { RowActionsContext } from './contexts/row-actions-context';

/** How long the typing stops before the server is asked, in milliseconds. */
const SEARCH_DEBOUNCE_MS = 500;

interface PrivacyAppListPageProps extends PrivacyNavigation {
  params?: PrivacyAppListParams;
  onParamsChange?: (params: PrivacyAppListParams) => void;
}

/**
 * The apps the privacy module reports on.
 *
 * What the list is narrowed to and where in it the reader is belong to whoever
 * hosts the screen, so a reload or a shared link opens on the same page of the
 * same filtered list. Without a host holding them they are held here, which is
 * what the embed does until its own address is wired up.
 *
 * Narrowing the list returns to the first page: the row a reader is looking for
 * is at the top of the narrowed list, not wherever the old page happened to land.
 *
 * @param props.openApp - Opens one app's findings; without it the rows are plain addresses.
 * @param props.params - What the list is narrowed to, as the host keeps it.
 * @param props.onParamsChange - Reports what the reader narrowed it to.
 */
export function PrivacyAppListPage({
  openApp,
  params,
  onParamsChange,
}: Readonly<PrivacyAppListPageProps> = {}) {
  const [ownParams, setOwnParams] = useState(DEFAULT_PRIVACY_APP_LIST_PARAMS);

  const listParams = params ?? ownParams;
  const changeParams = onParamsChange ?? setOwnParams;

  const { limit, offset, platform } = listParams;

  /* Which app's report is showing, and whether the settings panel is up. */
  const [reportFor, setReportFor] = useState<ApiPrivacyProject | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  /* The box holds what is typed; the host takes it once the typing stops. */
  const [query, setQuery] = useState(listParams.query);
  const searchTerm = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  /*
    Written from an effect because the host's own answer may be a navigation,
    which must not happen while this is rendering. A narrower list is read from
    its first page.
  */
  useEffect(() => {
    if (listParams.query !== searchTerm) {
      changeParams({ ...listParams, query: searchTerm, offset: 0 });
    }
  }, [searchTerm, listParams, changeParams]);

  const { data: page, isPending } = useQuery(
    privacyProjectsOptions({
      limit,
      offset,
      ...(listParams.query ? { package_name: listParams.query } : {}),
      ...(platform === ALL_PLATFORMS ? {} : { platform }),
    })
  );

  const privacyProjects = page?.items ?? [];
  const totalItems = page?.count ?? 0;

  const isFiltered = listParams.query !== '' || platform !== ALL_PLATFORMS;
  const hasNoRows = !isPending && totalItems === 0;

  const handlePlatformChange = (next: number) =>
    changeParams({ ...listParams, platform: next, offset: 0 });

  /* One handler for both: the bar reports the page it wants, however the reader asked for it. */
  const openPage = ({ limit: nextLimit, offset: nextOffset }: AkPaginationPage) =>
    changeParams({ ...listParams, limit: nextLimit, offset: nextOffset });

  return (
    <PrivacyNavigationContext value={{ openApp }}>
      <RowActionsContext value={{ onViewReport: setReportFor }}>
        <div
          className="min-h-full w-full bg-background-subtle px-5.25 pt-3.5 pb-5.25"
          data-test-privacy-app-list-page
        >
          <div className="mx-auto flex w-full max-w-300 flex-col gap-5.25">
            <div className="flex flex-col border border-border bg-background">
              <AppListHeader
                query={query}
                onQueryChange={setQuery}
                platform={platform}
                onPlatformChange={handlePlatformChange}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
            </div>

            <div className="flex flex-col bg-background">
              {hasNoRows && isFiltered && (
                <PrivacyStatus
                  illustration={<ProjectListEmptyIllustration />}
                  heading={akMT('noResultsFound')}
                  description={akMT('tryAdjustingFilter')}
                />
              )}

              {hasNoRows && !isFiltered && (
                <PrivacyStatus
                  illustration={<PrivacyUploadIllustration />}
                  heading={akMT('privacyModule.appListEmptyHeader')}
                  description={akMT('privacyModule.appListEmptyDescription')}
                />
              )}

              {!hasNoRows && (
                <AppListTable privacyProjects={privacyProjects} isPending={isPending} />
              )}

              {/* The count is only meaningful once a page has been read. */}
              {!isPending && totalItems > 0 && (
                <AkPagination
                  totalItems={totalItems}
                  limit={limit}
                  offset={offset}
                  itemPerPageOptions={PAGE_SIZES}
                  onPageChange={openPage}
                  onItemPerPageChange={openPage}
                  tableItemLabel={akMT('apps')}
                  perPageLabel={akMT('recordPerPage')}
                />
              )}
            </div>
          </div>

          <ReportDrawer
            fileId={reportFor?.latest_file ?? null}
            projectId={reportFor?.project ?? null}
            showAppDetails
            onClose={() => setReportFor(null)}
          />

          <SettingsDrawer open={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </div>
      </RowActionsContext>
    </PrivacyNavigationContext>
  );
}
