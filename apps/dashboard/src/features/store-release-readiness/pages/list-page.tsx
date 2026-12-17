import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Fragment, useEffect, useState } from 'react';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { akNotify } from '@irene/ui/notify';
import NoDataFound from '@irene/ui/svgs/no-data-found.svg?react';
import PrivacyUpload from '@irene/ui/svgs/privacy-upload.svg?react';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';

import {
  ALL_FILTER,
  LIST_PAGE_SIZES,
  type ListSearch,
} from '@/features/store-release-readiness/schemas/list-search';

import { ListHeader } from '@/features/store-release-readiness/components/list-header';
import { ReleaseCard } from '@/features/store-release-readiness/components/release-card';
import { ReleaseCardSkeleton } from '@/features/store-release-readiness/components/release-card-skeleton';
import { StatusPanel } from '@/features/store-release-readiness/components/status-panel';
import { scanListOptions } from '@/features/store-release-readiness/queries/store-release-readiness';

/** The placeholders the grid holds while a page is read. */
const SKELETON_CARDS = [1, 2, 3, 4, 5, 6];

type StoreReleaseReadinessListPageProps = {
  search: ListSearch;
  onSearchChange: (next: ListSearch) => void;
};

/**
 * The scans run for the organization, as cards, with a search, two filters and
 * pages.
 *
 * Every change of search, filter or page size goes back to the first page. A
 * scan still running is shown as it was read: the list is not asked for again
 * until the user changes what it shows.
 *
 * The search is handed in and handed back rather than read off a route, since
 * this app's own route and the embedded screen each keep it in their own
 * router.
 *
 * @param props.search - The page and filters the list shows.
 * @param props.onSearchChange - Writes a changed page or filter back to the address.
 */
export function StoreReleaseReadinessListPage({
  search,
  onSearchChange,
}: Readonly<StoreReleaseReadinessListPageProps>) {
  const scans = useQuery(
    scanListOptions({
      limit: search.app_limit,
      offset: search.app_offset,
      query: search.app_query,
      platform: search.app_platform,
      verdict: search.app_rejection_risk,
    })
  );

  useEffect(() => {
    if (scans.error) {
      akNotify.error(getApiErrorMessage(scans.error) ?? akMT('pleaseTryAgain'));
    }
  }, [scans.error]);

  const changeSearch = (change: Partial<ListSearch>) => onSearchChange({ ...search, ...change });

  /* The last page that arrived, kept on screen when a later page or filter fails to load. */
  const [lastPage, setLastPage] = useState(scans.data);

  if (scans.data && scans.data !== lastPage) {
    setLastPage(scans.data);
  }

  const page = scans.data ?? (scans.isError ? lastPage : undefined);

  /* Drawn while the first answer and every later page or filter is read, as the list is replaced. */
  const isLoading = scans.isPending || scans.isPlaceholderData;
  const totalScans = page?.count ?? 0;

  /* A first page that never arrived has nothing to keep on screen, so it offers a retry instead. */
  const hasFailedFirstLoad = scans.isError && !page;

  /* The page offset is left out: a later page of an unfiltered list is still unfiltered. */
  const isFiltered =
    search.app_query !== '' ||
    search.app_platform !== ALL_FILTER ||
    search.app_rejection_risk !== ALL_FILTER;

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col px-5.25 pt-3.5 pb-5.25">
      {/*
        The list starts the trail again and draws none, as the host's list does; rendered
        so landing here records that, and the next scan's trail starts from the list.
      */}
      <AkRouteBreadcrumbs />

      <ListHeader
        query={search.app_query}
        platform={search.app_platform}
        verdict={search.app_rejection_risk}
        onSearch={(query) => changeSearch({ app_query: query, app_offset: 0 })}
        onPlatformChange={(platform) => changeSearch({ app_platform: platform, app_offset: 0 })}
        onVerdictChange={(verdict) => changeSearch({ app_rejection_risk: verdict, app_offset: 0 })}
        onClearFilters={() =>
          changeSearch({ app_platform: ALL_FILTER, app_rejection_risk: ALL_FILTER, app_offset: 0 })
        }
      />

      {isLoading && (
        <div
          className="
            grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] justify-items-stretch gap-5.25
          "
          aria-busy
          aria-label={akMT('loading')}
          data-test-store-release-readiness-list-loading
        >
          {SKELETON_CARDS.map((card) => (
            <ReleaseCardSkeleton key={card} />
          ))}
        </div>
      )}

      {!isLoading && hasFailedFirstLoad && (
        <StatusPanel
          heading={akMT('somethingWentWrong')}
          illustration={<NoDataFound aria-hidden />}
          action={
            <AkButton
              loading={scans.isFetching}
              onClick={() => void scans.refetch()}
              data-test-store-release-readiness-list-retry
            >
              {akMT('retry')}
            </AkButton>
          }
          data-test-store-release-readiness-list-error
        />
      )}

      {!isLoading && !hasFailedFirstLoad && totalScans === 0 && !isFiltered && (
        <StatusPanel
          heading={akMT('storeReleaseReadiness.listEmptyHeader')}
          description={akMT('storeReleaseReadiness.listEmptyDescription')}
          illustration={<PrivacyUpload aria-hidden />}
          data-test-store-release-readiness-list-empty
        />
      )}

      {!isLoading && !hasFailedFirstLoad && totalScans === 0 && isFiltered && (
        <StatusPanel
          heading={akMT('noResultsFound')}
          description={akMT('tryAdjustingFilter')}
          illustration={<ProjectListEmpty aria-hidden />}
          data-test-store-release-readiness-list-empty
        />
      )}

      {!isLoading && totalScans > 0 && (
        <Fragment>
          <div
            className="
              grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] justify-items-stretch gap-5.25
            "
          >
            {page?.items.map((scan) => (
              <Link
                key={scan.id}
                to="/dashboard/store-release-readiness/scan-results/$scanId"
                params={{ scanId: String(scan.id) }}
                className="block rounded-xs text-inherit no-underline hover:shadow-7"
                data-test-store-release-readiness-card-link={scan.id}
              >
                <ReleaseCard scan={scan} />
              </Link>
            ))}
          </div>

          <AkPagination
            totalItems={totalScans}
            limit={search.app_limit}
            offset={search.app_offset}
            itemPerPageOptions={LIST_PAGE_SIZES}
            onPageChange={({ limit, offset }) =>
              changeSearch({ app_limit: limit, app_offset: offset })
            }
            onItemPerPageChange={({ limit }) => changeSearch({ app_limit: limit, app_offset: 0 })}
            tableItemLabel={akMT('scans')}
            perPageLabel={akMT('recordPerPage')}
          />
        </Fragment>
      )}
    </div>
  );
}
