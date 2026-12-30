import { defaultStringifySearch } from '@tanstack/react-router';
import { useEffect } from 'react';
import type { z } from 'zod';

import { sbomPath } from '@/features/sbom/utils/paths';
import type { appScansSearchSchema } from '@/features/sbom/utils/app-scans-search-schema';
import type { appsSearchSchema } from '@/features/sbom/utils/apps-search-schema';

import { useSteppedAway } from './use-stepped-away';

/** Where irene's `utils/sbom-list-view.ts` reads the address a list was left at. */
const LIST_LEFT_KEY = 'irene:sbom-list-left';

type AppsSearch = z.output<typeof appsSearchSchema>;
type AppScansSearch = z.output<typeof appScansSearchSchema>;

/** The page each app's past analyses were last on, by SBOM project, for as long as the document lives. */
const appScansSearches = new Map<string, AppScansSearch>();

/**
 * The page an app's past analyses were last left at, which a link to them opens again.
 *
 * Forgotten on a reload, as irene's own router forgets the params it remembers.
 *
 * @param projectId - The SBOM project, since each app has a page of its own.
 */
export const rememberedAppScansSearch = (projectId: string) => appScansSearches.get(projectId);

/**
 * Leaves a list's address for irene, as its router would write it.
 *
 * Kept apart from the recorded trail, which the inventory uses: the apps list is
 * the top of the trail, so it has no step there to hold an address.
 */
function leaveListAddress(address: string) {
  try {
    window.sessionStorage.setItem(LIST_LEFT_KEY, address);
  } catch (error) {
    /* A browser that denies its storage leaves irene with what it opened the list at. */
    if (!(error instanceof DOMException)) {
      throw error;
    }
  }
}

/**
 * Leaves the apps list's filters and page for irene ahead of Back and Forward,
 * for the "SCA" step and the sidebar to return to.
 *
 * @param search - The search params of the open list.
 */
export function useAppsStep(search: AppsSearch) {
  const path = sbomPath({ page: 'apps' });

  useSteppedAway(path, () => leaveListAddress(`${path}${defaultStringifySearch(search)}`));
}

/**
 * Remembers the page of an app's past analyses, and leaves it for irene ahead of
 * Back and Forward, for the past analyses step to return to.
 *
 * @param projectId - The SBOM project the open page is of.
 * @param search - The search params of the open page.
 */
export function useAppScansStep(projectId: string, search: AppScansSearch) {
  const path = sbomPath({ page: 'appScans', projectId });

  useEffect(() => {
    appScansSearches.set(projectId, search);
  }, [projectId, search]);

  useSteppedAway(path, () => leaveListAddress(`${path}${defaultStringifySearch(search)}`));
}
