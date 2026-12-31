import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';

import {
  narrowRaspApps,
  RASP_APP_PLATFORMS,
  RASP_APP_PROTECTED_VIA,
  RASP_APPS_PAGE_SIZES,
  type RaspAppListFilters,
} from '@/features/rasp/utils/app-list';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppListOptions } from '@/features/rasp/queries/common';
import { useUrlState } from '@/hooks/use-url-state';

import { RaspAppsTable, RaspAppsTableSkeleton } from './components/apps-table';
import { RaspAppsToolbar } from './components/apps-toolbar';

/** What the address keeps of the list, and where each starts. */
const APPS_URL_STATE = {
  app_query: '',
  app_platform: '',
  app_protected_via: '',
  app_limit: RASP_APPS_PAGE_SIZES[0],
  app_offset: 0,
};

/** A filter's value from the address, or none when it is not one the list offers. */
const offeredOr = (options: readonly string[], value: string) =>
  options.includes(value) ? value : '';

/**
 * What the list is narrowed by, kept in the address.
 *
 * The search field shows its own text, since the address follows a keystroke
 * only once the router has navigated and a field that waits for it drops
 * letters. An address that loses its search, as the menu's link to this page
 * makes it do, empties the field too.
 */
function useAppsUrlState() {
  const [url, changeUrl] = useUrlState(APPS_URL_STATE);
  const [query, setQuery] = useState(url.app_query);
  const [seenQuery, setSeenQuery] = useState(url.app_query);

  if (seenQuery !== url.app_query) {
    setSeenQuery(url.app_query);

    if (!url.app_query) {
      setQuery('');
    }
  }

  const filters: RaspAppListFilters = {
    query,
    platform: offeredOr(RASP_APP_PLATFORMS, url.app_platform),
    protectedVia: offeredOr(RASP_APP_PROTECTED_VIA, url.app_protected_via),
  };

  /* A narrowed list is a different list, so it starts at its own first page. */
  const changeFilters = (next: Partial<RaspAppListFilters>) => {
    const merged = { ...filters, ...next };

    setQuery(merged.query);

    changeUrl({
      app_query: merged.query,
      app_platform: merged.platform,
      app_protected_via: merged.protectedVia,
      app_offset: 0,
    });
  };

  return {
    filters,
    changeFilters,
    limit: url.app_limit,
    offset: url.app_offset,
    changePage: ({ limit, offset }: { limit: number; offset: number }) =>
      changeUrl({ app_limit: limit, app_offset: offset }),
  };
}

/**
 * Every app the organization protects: how each is protected, how its
 * production build stands, its policy and its last week of detections.
 *
 * The whole list is read at once and is searched, filtered, ordered and paged
 * here, since rasp-api does none of that yet. Protecting an app is offered by
 * the top bar.
 */
export function RaspAppsPage() {
  const apps = useQuery(raspAppListOptions(useRaspOrganizationId()));
  const { filters, changeFilters, limit, offset, changePage } = useAppsUrlState();
  const { query, platform, protectedVia } = filters;

  const matching = useMemo(
    () => narrowRaspApps(apps.data ?? [], { query, platform, protectedVia }),
    [apps.data, query, platform, protectedVia]
  );

  const total = apps.data?.length ?? 0;
  const isNarrowed = Boolean(query.trim() || platform || protectedVia);

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.apps.list.title')}
        subtitle={akMT('rasp.apps.list.subtitle')}
      />

      <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
        {(apps.isPending || total > 0) && (
          <RaspAppsToolbar
            filters={filters}
            onChange={changeFilters}
            onClear={() => changeFilters({ query: '', platform: '', protectedVia: '' })}
            shown={isNarrowed && apps.data ? { count: matching.length, total } : undefined}
          />
        )}

        {apps.isPending && <RaspAppsTableSkeleton />}

        {apps.isError && <RaspErrorState error={apps.error} onRetry={() => void apps.refetch()} />}

        {apps.data && total === 0 && (
          <RaspEmptyState
            picture={<ProjectListEmpty aria-hidden className="mb-4" />}
            title={akMT('rasp.apps.list.emptyTitle')}
            hint={akMT('rasp.apps.list.emptyHint')}
          />
        )}

        {total > 0 && (
          <RaspAppsTable apps={matching} limit={limit} offset={offset} onPageChange={changePage} />
        )}
      </section>
    </RaspPage>
  );
}
