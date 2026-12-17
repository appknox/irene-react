import { Outlet, useNavigate, useParams, useRouter, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, type RefObject } from 'react';

import {
  LIST_SEARCH_DEFAULTS,
  listSearchSchema,
} from '@/features/store-release-readiness/schemas/list-search';

import {
  SCAN_RESULTS_SEARCH_DEFAULTS,
  scanResultsSearchSchema,
} from '@/features/store-release-readiness/schemas/scan-results-search';

import { useRefreshScansAfterUpload } from '@/features/store-release-readiness/hooks/use-refresh-scans-after-upload';
import { StoreReleaseReadinessListPage } from '@/features/store-release-readiness/pages/list-page';
import { StoreReleaseReadinessPolicyDetailsPage } from '@/features/store-release-readiness/pages/policy-details-page';
import { StoreReleaseReadinessScanResultsPage } from '@/features/store-release-readiness/pages/scan-results-page';
import { useUploadsInFlight } from '@/features/upload-app/hooks/use-uploads-in-flight';

/**
 * A search with every value left at its default taken out, so the address
 * carries only what the reader chose, as this app's own routes write it.
 *
 * @param search - The search as the page hands it back.
 * @param defaults - What each key reads as when the address leaves it out.
 * @returns The keys whose value differs from its default.
 */
function withoutDefaults(search: Record<string, unknown>, defaults: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(search).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(defaults[key])
    )
  );
}

/** The list's address, which the host's navigation links to. */
const LIST_PATH = '/dashboard/store-release-readiness';

/**
 * Opens the list when one of the host's own links to it is clicked from another
 * page of the screen.
 *
 * The host's router does not see the screen move between its pages, so after the
 * screen opens a scan from the list the host still holds its list route, and its
 * navigation link to the list is a transition to where it already is: it does
 * nothing. The screen moves itself there instead. The click is left to the host
 * as well; where the host does transition, it puts the screen up again at the list,
 * which is where this sends it anyway. A link inside the screen, a click with a
 * modifier and a click on the list itself are left alone.
 *
 * @param frame - The screen's own frame, whose links its router already handles.
 */
function useHostLinkToList(frame: RefObject<HTMLDivElement | null>) {
  const router = useRouter();
  const navigate = useNavigate();

  useEffect(() => {
    const openListFromHost = (event: MouseEvent) => {
      const opensElsewhere =
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

      const link = event.target instanceof Element ? event.target.closest('a') : null;

      if (
        opensElsewhere ||
        !link ||
        link.pathname !== LIST_PATH ||
        frame.current?.contains(link) ||
        router.state.location.pathname === LIST_PATH
      ) {
        return;
      }

      void navigate({ to: LIST_PATH });
    };

    document.addEventListener('click', openListFromHost);

    return () => document.removeEventListener('click', openListFromHost);
  }, [frame, navigate, router]);
}

/**
 * Reads the scan list again when an upload made through the host's own popover
 * reaches analysing, as this app's top bar does for its own.
 *
 * The host tells only its own list service, which feeds nothing on this screen, so
 * the screen watches the account's uploads itself, through the same hook as the
 * top bar. Held by the frame, the statuses seen survive a move between pages.
 */
function useRefreshListAfterHostUpload() {
  useUploadsInFlight(useRefreshScansAfterUpload());
}

/**
 * The frame every page of the screen sits in, sized to the host's main area.
 *
 * The host pads that area by 0.5em of its 14px root and its own pages cancel it
 * with a negative margin, since a page draws its own gutters and the finding's
 * header is full-bleed. The min-height is the host's page height, so the
 * background still fills the viewport when a page is short. It stays mounted
 * as the pages under it change.
 */
export function StoreReleaseReadinessFrame() {
  const frame = useRef<HTMLDivElement>(null);

  useHostLinkToList(frame);
  useRefreshListAfterHostUpload();

  return (
    <div
      ref={frame}
      className="-m-1.75 grid min-h-[calc(100vh-56px)] content-start bg-background-subtle"
      data-test-store-release-readiness-frame
    >
      <Outlet />
    </div>
  );
}

/**
 * The scan list, routed by the screen's own router.
 *
 * The page and filters are read from the search and written back to it, so a
 * reload or a shared link opens the same page of the same filtered list.
 * Filtering keeps the pathname, so the address is replaced rather than pushed.
 */
export function StoreReleaseReadinessList() {
  const navigate = useNavigate();
  const search = listSearchSchema.parse(useSearch({ strict: false }));

  return (
    <StoreReleaseReadinessListPage
      search={search}
      onSearchChange={(next) =>
        void navigate({
          to: '/dashboard/store-release-readiness',
          search: withoutDefaults(next, LIST_SEARCH_DEFAULTS),
        })
      }
    />
  );
}

/** One scan's results, with the scan read from the path and the narrowing from the search. */
export function StoreReleaseReadinessScanResults() {
  const navigate = useNavigate();
  const { scanId = '' } = useParams({ strict: false });
  const search = scanResultsSearchSchema.parse(useSearch({ strict: false }));

  return (
    <StoreReleaseReadinessScanResultsPage
      scanId={scanId}
      search={search}
      onSearchChange={(next) =>
        void navigate({
          to: '/dashboard/store-release-readiness/scan-results/$scanId',
          params: { scanId },
          search: withoutDefaults(next, SCAN_RESULTS_SEARCH_DEFAULTS),
        })
      }
    />
  );
}

/** One finding of a scan, which the route has read before this draws. */
export function StoreReleaseReadinessPolicyDetails() {
  const { scanId = '', findingId = '' } = useParams({ strict: false });

  return <StoreReleaseReadinessPolicyDetailsPage scanId={scanId} findingId={findingId} />;
}
