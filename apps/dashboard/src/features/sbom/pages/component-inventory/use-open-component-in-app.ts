import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { getApiErrorMessage, unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { SbomComponent, SbomInventoryComponent, SbomProject } from '@irene/api/services/sbom';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { sbomFileComponentsQuery } from '@/features/sbom/queries/sbom';
import { cleanVersion, latestScanId } from '@/relations/sbom';

/** How many of a scan's components are looked through at a time. */
const LOOKUP_PAGE_SIZE = 100;

/** Says why the server refused, except for a rate limit, which its countdown tells. */
const sayRefused = unlessRateLimited((error: unknown) =>
  akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'))
);

type ReadPage = (offset: number) => Promise<{ count: number; items: SbomComponent[] }>;

/**
 * The scan and the project a row leads to.
 *
 * A row of the history is one past scan and names its project by the app's own
 * id, where a row of the latest scans goes by its SBOM project's id, so the two
 * are read differently.
 */
const scanOf = (app: SbomProject, hasHistory: boolean) =>
  hasHistory
    ? { fileId: app.sbFileId, projectId: app.projectId }
    : { fileId: latestScanId(app), projectId: app.id };

/**
 * The scan's own component that an inventory component stands for: the one of
 * the same reference and version, else the first of the same reference.
 *
 * The scan is searched by name, and a common name fills more than one page, so
 * it is read on until the exact one turns up or the pages end.
 */
async function findInScan(component: SbomInventoryComponent, readPage: ReadPage) {
  /* The server leaves the version out of some components, which its type does not say. */
  const version = (component.version ?? '').trim();
  let sameReference: SbomComponent | undefined;
  let read = 0;
  let hasMore = true;

  while (hasMore) {
    const { count, items } = await readPage(read);
    const matches = items.filter(({ bomRef }) => bomRef === component.bomRef);
    const exact = matches.find((match) => cleanVersion(match.version) === version);

    if (exact) {
      return exact;
    }

    sameReference ??= matches[0];
    read += items.length;
    /* An empty page ends the reading, as a count that is never reached would not. */
    hasMore = items.length > 0 && read < count;
  }

  return sameReference;
}

/**
 * Opens an inventory component inside one of the apps that hold it.
 *
 * The inventory names a component across every app, so the scan is asked for
 * its own record of it first. A second app pressed meanwhile takes over, and
 * the lookup is given up when the component changes, which closing the drawer
 * does, and when the page is left.
 *
 * @param component - The component whose apps are listed; `null` while the drawer is closed.
 * @returns What opens an app's row, by whether the row is one of the history.
 */
export function useOpenComponentInApp(component: SbomInventoryComponent | null) {
  const queryClient = useQueryClient();
  const navigation = useSbomNavigation();
  const lookup = useRef<AbortController | null>(null);

  useEffect(() => () => lookup.current?.abort(), [component]);

  return async (app: SbomProject, hasHistory: boolean) => {
    const { fileId, projectId } = scanOf(app, hasHistory);

    lookup.current?.abort();

    if (!component || !fileId || !projectId) {
      return;
    }

    const { signal } = (lookup.current = new AbortController());

    const readPage: ReadPage = async (offset) => {
      const page = await queryClient.fetchQuery({
        ...sbomFileComponentsQuery(fileId, {
          q: component.componentName || component.name,
          limit: LOOKUP_PAGE_SIZE,
          offset,
        }),
        staleTime: 0,
      });

      signal.throwIfAborted();

      return page;
    };

    try {
      const found = await findInScan(component, readPage);

      if (!found) {
        akNotify.error(akMT('sbomModule.componentInventory.componentNotFoundInApp'));

        return;
      }

      navigation.open({
        page: 'componentDetails',
        projectId,
        fileId,
        componentId: found.id,
        parentId: '0',
        tab: 'overview',
      });
    } catch (error) {
      if (!signal.aborted) {
        sayRefused(error);
      }
    }
  };
}
