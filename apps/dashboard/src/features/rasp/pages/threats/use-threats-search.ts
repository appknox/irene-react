import { useNavigate, useSearch } from '@tanstack/react-router';
import { createContext, useCallback, useContext, useMemo } from 'react';

import type { RaspThreatRange, RaspThreatSeverity } from '@irene/api/services/rasp';

import { raspThreatsSearch, type RaspThreatsSearch } from './search';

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

/**
 * The one app whose page the detections are shown on; empty in Threat Center,
 * which shows every app's and may be narrowed to one by its address.
 */
export const RaspThreatsOfAppContext = createContext('');

const NO_PAGE = { offset: undefined, until: undefined };
const NO_DRAWER = { event: undefined, device: undefined, pattern: undefined };

/**
 * What Threat Center's address says, and how to change it.
 *
 * The address is the state: the range, the filters, the page and the open
 * drawer all survive a refresh, and the tabs share them. Changes replace the
 * history entry, so Back leaves the screen rather than walking its filters.
 *
 * On an app's own page every read is narrowed to that app, and an app or a
 * platform in the address is not looked at.
 */
export function useThreatsSearch() {
  const ofApp = useContext(RaspThreatsOfAppContext);
  const address = useSearch({ strict: false });
  const navigate = useNavigate();

  const search = useMemo(() => {
    const said = raspThreatsSearch.parse(address);

    return ofApp ? { ...said, app: undefined, platform: undefined } : said;
  }, [address, ofApp]);

  const { app, platform, range = DEFAULT_RANGE } = search;

  const change = useCallback(
    (next: Partial<RaspThreatsSearch>) =>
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

    /** The app whose page this is, empty in Threat Center. */
    ofApp,

    /** What every read is narrowed by, as rasp-api names it. */
    scope: useMemo(
      () => ({ range, app_id: ofApp || app, platform }),
      [range, ofApp, app, platform]
    ),

    changeRange: (next: RaspThreatRange) => change({ range: next, ...NO_PAGE }),
    changeView: (view: RaspThreatsSearch['view']) => change({ view, ...NO_PAGE, ...NO_DRAWER }),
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
