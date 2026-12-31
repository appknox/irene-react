import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback, useMemo } from 'react';

import type { RaspThreatRange, RaspThreatSeverity } from '@irene/api/services/rasp';

/** The range Threat Center opens on. */
const DEFAULT_RANGE: RaspThreatRange = '7d';

/** How many rows a page of a list may hold; the first is what a list opens with. */
export const RASP_THREATS_PAGE_SIZES = [10, 25, 50];

/** What the filters narrow by. An absent value narrows nothing. */
export interface RaspThreatFilters {
  app?: string;
  platform?: string;
  severity?: RaspThreatSeverity;
  detection?: string;
  query?: string;
}

/** The one thing the drawer is open on. */
export type RaspThreatDrawerTarget = { event: string } | { device: string } | { pattern: string };

const NO_PAGE = { offset: undefined, until: undefined };
const NO_DRAWER = { event: undefined, device: undefined, pattern: undefined };

/**
 * What Threat Center's address says, and how to change it.
 *
 * The address is the state: the range, the filters, the page and the open
 * drawer all survive a refresh, and the tabs share them. Changes replace the
 * history entry, so Back leaves the screen rather than walking its filters.
 */
export function useThreatsSearch() {
  const search = useSearch({ from: '/_authenticated/dashboard_/rasp/threats' });
  const navigate = useNavigate();
  const { app, platform, range = DEFAULT_RANGE } = search;

  const change = useCallback(
    (next: Partial<typeof search>) =>
      void navigate({
        to: '.',
        search: (current: Record<string, unknown>) => ({ ...current, ...next }),
        replace: true,
      }),
    [navigate]
  );

  /* A narrowed list is a different list, so it starts at its own first page. */
  const changeFilters = useCallback(
    (next: RaspThreatFilters) => change({ ...next, ...NO_PAGE }),
    [change]
  );

  return {
    search,
    range,

    /** What every read is narrowed by, as rasp-api names it. */
    scope: useMemo(() => ({ range, app_id: app, platform }), [range, app, platform]),

    changeRange: (next: RaspThreatRange) => change({ range: next, ...NO_PAGE }),
    changeFilters,
    clearFilters: () =>
      changeFilters({
        app: undefined,
        platform: undefined,
        severity: undefined,
        detection: undefined,
        query: undefined,
      }),
    changePage: (page: { limit: number; offset: number }, until?: string) =>
      change({ ...page, until: page.offset > 0 ? until : undefined }),
    openDrawer: useCallback(
      (target: RaspThreatDrawerTarget) => change({ ...NO_DRAWER, ...target }),
      [change]
    ),
    closeDrawer: () => change(NO_DRAWER),
  };
}
