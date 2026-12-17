import { faker } from '@faker-js/faker';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  StoreReleaseReadinessEndpoints,
  type ApiStoreReleaseReadinessScan,
} from '@irene/api/services/store-release-readiness';

import { queryClient } from '@irene/api';
import { tagRecordForCaching } from '@irene/api/normalization';
import { FileEndpoints } from '@irene/api/services/file';
import { SubmissionEndpoints, type ApiSubmission } from '@irene/api/services/submission';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { WEBSOCKET_EVENTS } from '@irene/websocket/testing';
import type { ApiPage } from '@irene/api/utils/pagination';

import {
  buildFile,
  buildServerConfiguration,
  buildSession,
  buildStoreReleaseReadinessFinding,
  buildStoreReleaseReadinessScan,
  buildStoreReleaseReadinessScanFinding,
  buildSubmission,
} from '@tests/factories';

import { mountIreneComponent, type MountedComponent } from '@/embed/mount-component';
import { submissionKeys } from '@/features/upload-app/queries/submission';
import { mockOrganizationFeatures } from '@tests/organization';
import { buildAPITestURL, server } from '@tests/server';
import { websocketTransport } from '@tests/setup';

const BASE = '/dashboard/store-release-readiness';

/** A scan's address. */
const scanAddress = (scanId: number) => `${BASE}/scan-results/${scanId}`;

/** A finding's address. */
const findingAddress = (scanId: number, findingId: number) =>
  `${scanAddress(scanId)}/findings/${findingId}`;

/** Puts the host at an address, the way it would be before the screen mounts. */
const hostIsAt = (address: string) => window.history.replaceState({}, '', address);

/** Finds the one element carrying a `data-test-*` attribute, with an optional value. */
const element = (name: string, value?: string | number) => {
  const selector =
    value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${String(value)}"]`;

  const found = document.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`No element matches ${selector}`);
  }

  return found;
};

/** Answers the list with these scans. */
const mockScanList = (scans: ApiStoreReleaseReadinessScan[]) =>
  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
      HttpResponse.json({ count: scans.length, next: null, previous: null, results: scans })
    )
  );

/** Answers a completed scan, its file, and one finding it lists. */
const mockScanWithFinding = () => {
  const listed = buildStoreReleaseReadinessScanFinding({ passed: false });

  const scan = buildStoreReleaseReadinessScan({
    status: ENUMS.STORE_RELEASE_SCAN_STATUS.COMPLETED,
    findings: [listed],
  });

  const finding = buildStoreReleaseReadinessFinding({ id: listed.id, title: listed.title });

  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
      HttpResponse.json(scan)
    ),
    http.get(buildAPITestURL(FileEndpoints.file(scan.file)), () =>
      HttpResponse.json(buildFile({ id: scan.file }))
    ),
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(finding.id)), () =>
      HttpResponse.json(finding)
    )
  );

  return { scan, finding };
};

/** The host's main area, which its pages scroll in, with the mount point inside it. */
let hostMain: HTMLElement;
let mounted: MountedComponent | undefined;

/**
 * Mounts a screen the way irene's `react-component` modifier does: by name,
 * inside the host's main area, with a callback for when it has content.
 *
 * @param name - The name the host's template asks for.
 * @returns What the host is told once the screen has content.
 */
async function mountAsHost(name = 'StoreReleaseReadiness') {
  const onReady = vi.fn();
  const element = document.createElement('div');

  hostMain.append(element);

  mounted = await act(async () => mountIreneComponent(element, { name, onReady }));

  return { onReady };
}

describe('Store Release Readiness as irene mounts it', () => {
  /*
    The registry loads the screen on demand. Loaded once here, so the first test does not
    spend its wait on compiling the module rather than on the screen it is about.
  */
  beforeAll(async () => {
    await Promise.all([
      import('.'),
      import('@/features/store-release-readiness/components/upselling'),
    ]);
  });

  beforeEach(() => {
    window.sessionStorage.clear();
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ store_release_readiness: true });

    hostMain = document.createElement('main');
    hostMain.id = 'ak-dashboard-main-scroll-container';
    hostMain.scrollTo = vi.fn();
    document.body.append(hostMain);
  });

  afterEach(async () => {
    await act(async () => {
      mounted?.destroy();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    mounted = undefined;
    hostMain.remove();
    clearStoredSession();
    hostIsAt('/');
    vi.restoreAllMocks();
  });

  it('draws the scan list at the list address', async () => {
    const scan = buildStoreReleaseReadinessScan();

    mockScanList([scan]);
    hostIsAt(BASE);

    const { onReady } = await mountAsHost();

    await waitFor(() =>
      expect(element('store-release-readiness-card-link', scan.id)).toBeInTheDocument()
    );

    await waitFor(() => expect(onReady).toHaveBeenCalledOnce());
  });

  it('draws one scan, with the trail back to the list, at its address', async () => {
    const { scan } = mockScanWithFinding();

    hostIsAt(scanAddress(scan.id));

    await mountAsHost();

    expect(
      await screen.findByRole('heading', { name: akMT('storeReleaseReadiness.assessmentResults') })
    ).toBeInTheDocument();

    expect(screen.getByRole('link', { name: akMT('storeReleaseReadiness.title') })).toHaveAttribute(
      'href',
      BASE
    );
  });

  it('draws the finding its address names', async () => {
    const { scan, finding } = mockScanWithFinding();

    hostIsAt(findingAddress(scan.id, finding.id));

    await mountAsHost();

    await waitFor(() =>
      expect(element('store-release-readiness-policy-details-title')).toHaveTextContent(
        finding.title
      )
    );
  });

  it('starts the trail again when the reader goes back to the list and opens another scan', async () => {
    const first = mockScanWithFinding();
    const second = mockScanWithFinding();

    mockScanList([first.scan, second.scan]);
    hostIsAt(BASE);

    await mountAsHost();

    await userEvent.click(
      await waitFor(() => element('store-release-readiness-card-link', first.scan.id))
    );

    await userEvent.click(
      await waitFor(() =>
        element('store-release-readiness-assessment-policy-cell', first.finding.id)
      )
    );

    await waitFor(() =>
      expect(window.location.pathname).toBe(findingAddress(first.scan.id, first.finding.id))
    );

    await userEvent.click(
      await screen.findByRole('link', { name: akMT('storeReleaseReadiness.title') })
    );

    await userEvent.click(
      await waitFor(() => element('store-release-readiness-card-link', second.scan.id))
    );

    await waitFor(() => expect(window.location.pathname).toBe(scanAddress(second.scan.id)));

    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });

    await waitFor(() =>
      expect(
        within(trail)
          .getAllByRole('listitem')
          .map((step) => step.textContent)
      ).toEqual([`${akMT('storeReleaseReadiness.title')}/`, akMT('scanResults')])
    );
  });

  it('links the scan in the trail on its finding when irene opened the scan', async () => {
    const { scan, finding } = mockScanWithFinding();

    /* irene records each step by its route name and record alone, with no address. */
    window.sessionStorage.setItem(
      'lastBreadcrumbsState',
      JSON.stringify({
        route: 'authenticated.dashboard.store-release-readiness.scan-results',
        items: [
          {
            title: akMT('storeReleaseReadiness.title'),
            route: 'authenticated.dashboard.store-release-readiness.index',
          },
          {
            title: akMT('scanResults'),
            route: 'authenticated.dashboard.store-release-readiness.scan-results',
            models: [String(scan.id)],
          },
        ],
      })
    );

    hostIsAt(scanAddress(scan.id));

    await mountAsHost();

    await userEvent.click(
      await waitFor(() => element('store-release-readiness-assessment-policy-cell', finding.id))
    );

    await waitFor(() => expect(window.location.pathname).toBe(findingAddress(scan.id, finding.id)));

    expect(await screen.findByRole('link', { name: akMT('scanResults') })).toHaveAttribute(
      'href',
      scanAddress(scan.id)
    );
  });

  it('reads a scan again when the server names it as it progresses', async () => {
    const { scan } = mockScanWithFinding();
    let scanReads = 0;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () => {
        scanReads += 1;

        return HttpResponse.json(scan);
      })
    );

    hostIsAt(scanAddress(scan.id));

    await mountAsHost();

    await waitFor(() => element('store-release-readiness-scan-results-details-risk'));
    await waitFor(() => expect(websocketTransport.room).toBeDefined());

    const readsBefore = scanReads;

    act(() => {
      websocketTransport.emit(WEBSOCKET_EVENTS.object, {
        id: scan.id,
        type: 'store-release-readiness-scans',
      });
    });

    await waitFor(() => expect(scanReads).toBeGreaterThan(readsBefore));
  });

  it('sends a finding that no longer exists back to its scan', async () => {
    const { scan } = mockScanWithFinding();
    const missingId = faker.number.int({ min: 10000, max: 19999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(missingId)), () =>
        HttpResponse.json({ detail: faker.lorem.sentence() }, { status: 404 })
      )
    );

    hostIsAt(findingAddress(scan.id, missingId));

    await mountAsHost();

    await waitFor(() => expect(window.location.pathname).toBe(scanAddress(scan.id)));

    expect(element('store-release-readiness-scan-results')).toBeInTheDocument();
  });

  /* Back from the scan would reach the dead address, which redirects again, so it is replaced. */
  it('leaves no history entry for a missing finding', async () => {
    const { scan } = mockScanWithFinding();
    const missingId = faker.number.int({ min: 10000, max: 19999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(missingId)), () =>
        HttpResponse.json({ detail: faker.lorem.sentence() }, { status: 404 })
      )
    );

    hostIsAt(findingAddress(scan.id, missingId));

    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');

    await mountAsHost();

    await waitFor(() =>
      expect(replaceState).toHaveBeenCalledWith(expect.anything(), '', scanAddress(scan.id))
    );

    expect(pushState).not.toHaveBeenCalled();
  });

  it('shows the route error card for a finding that fails for any other reason', async () => {
    const { scan } = mockScanWithFinding();
    const failingId = faker.number.int({ min: 10000, max: 19999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(failingId)), () =>
        HttpResponse.json({ detail: faker.lorem.sentence() }, { status: 500 })
      )
    );

    hostIsAt(findingAddress(scan.id, failingId));

    await mountAsHost();

    expect(await screen.findByRole('alert', {}, { timeout: 5000 })).toHaveAttribute(
      'data-test-route-error'
    );

    expect(document.querySelector('[data-test-store-release-readiness-policy-details-title]')).toBe(
      null
    );
  });

  /* As with a missing finding: Back must not return to a scan that sends the reader away again. */
  it('leaves no history entry for a scan that fails to load', async () => {
    const scanId = faker.number.int({ min: 10000, max: 19999 });

    mockScanList([buildStoreReleaseReadinessScan()]);

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scanId)), () =>
        HttpResponse.json({ detail: faker.lorem.sentence() }, { status: 404 })
      )
    );

    hostIsAt(scanAddress(scanId));

    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');

    await mountAsHost();

    await waitFor(() => expect(replaceState).toHaveBeenCalledWith(expect.anything(), '', BASE));

    expect(pushState).not.toHaveBeenCalled();
  });

  it('opens a scan from the list and its finding from the scan without mounting again', async () => {
    const { scan, finding } = mockScanWithFinding();

    mockScanList([scan]);
    hostIsAt(BASE);

    const pushState = vi.spyOn(window.history, 'pushState');
    const { onReady } = await mountAsHost();

    /* The frame the screen draws once; a remount would put a new one up. */
    const frame = await waitFor(() => element('store-release-readiness-frame'));

    await userEvent.click(
      await waitFor(() => element('store-release-readiness-card-link', scan.id))
    );

    await waitFor(() => expect(window.location.pathname).toBe(scanAddress(scan.id)));

    await userEvent.click(
      await waitFor(() => element('store-release-readiness-assessment-policy-cell', finding.id))
    );

    await waitFor(() => expect(window.location.pathname).toBe(findingAddress(scan.id, finding.id)));

    expect(
      await waitFor(() => element('store-release-readiness-policy-details-title'))
    ).toHaveTextContent(finding.title);

    /* Each move crosses one of irene's routes, so each is its own history entry. */
    expect(pushState).toHaveBeenCalledTimes(2);
    expect(element('store-release-readiness-frame')).toBe(frame);
    expect(onReady).toHaveBeenCalledOnce();
  });

  it("takes the host's scroll container to the top when it opens another page", async () => {
    const { scan } = mockScanWithFinding();

    mockScanList([scan]);
    hostIsAt(BASE);

    await mountAsHost();

    const cardLink = await waitFor(() => element('store-release-readiness-card-link', scan.id));

    vi.mocked(hostMain.scrollTo).mockClear();

    await userEvent.click(cardLink);

    await waitFor(() =>
      expect(hostMain.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    );
  });

  it('leaves the scroll container where it is when a filter changes', async () => {
    const { scan } = mockScanWithFinding();

    hostIsAt(scanAddress(scan.id));

    await mountAsHost();

    const statusFilter = await waitFor(() =>
      element('store-release-readiness-assessment-status-filter')
    );

    vi.mocked(hostMain.scrollTo).mockClear();

    await userEvent.click(statusFilter);
    await userEvent.click(await screen.findByRole('option', { name: akMT('failed') }));

    await waitFor(() => expect(window.location.search).toBe('?status=failed'));

    expect(hostMain.scrollTo).not.toHaveBeenCalled();
  });

  it('writes the list filter into the address and leaves the defaults out', async () => {
    mockScanList([buildStoreReleaseReadinessScan()]);
    hostIsAt(BASE);

    const replaceState = vi.spyOn(window.history, 'replaceState');

    await mountAsHost();

    await userEvent.click(await waitFor(() => element('store-release-readiness-platform-select')));

    await userEvent.click(await screen.findByRole('option', { name: akMT('ios') }));

    await waitFor(() => expect(window.location.search).toBe(`?app_platform=${ENUMS.PLATFORM.IOS}`));

    /* Filtering keeps the pathname, so it replaces the entry rather than adding one. */
    expect(replaceState).toHaveBeenCalled();
    expect(window.location.pathname).toBe(BASE);
  });

  it('adds a history entry for each page it moves to after opening at a scan', async () => {
    const { scan } = mockScanWithFinding();

    mockScanList([scan]);
    hostIsAt(scanAddress(scan.id));

    const pushState = vi.spyOn(window.history, 'pushState');

    await mountAsHost();

    await userEvent.click(
      await screen.findByRole('link', { name: akMT('storeReleaseReadiness.title') })
    );

    await waitFor(() => expect(window.location.pathname).toBe(BASE));

    expect(pushState).toHaveBeenCalledWith(expect.anything(), '', BASE);

    /* Back at the scan it opened at, which is still a move from the list's route. */
    await userEvent.click(
      await waitFor(() => element('store-release-readiness-card-link', scan.id))
    );

    await waitFor(() => expect(window.location.pathname).toBe(scanAddress(scan.id)));

    expect(pushState).toHaveBeenLastCalledWith(expect.anything(), '', scanAddress(scan.id));
  });

  describe("irene's own link to the list", () => {
    let hostLink: HTMLAnchorElement;

    /* irene's `LinkTo` takes the click itself, so the browser never follows it. */
    beforeEach(() => {
      hostLink = document.createElement('a');
      hostLink.href = BASE;
      hostLink.textContent = faker.lorem.words(3);
      hostLink.addEventListener('click', (event) => event.preventDefault());
      document.body.prepend(hostLink);
    });

    afterEach(() => hostLink.remove());

    /** Opens the list, then a scan from it, inside the screen. */
    const openScanFromList = async () => {
      const { scan } = mockScanWithFinding();

      mockScanList([scan]);
      hostIsAt(BASE);

      await mountAsHost();

      await userEvent.click(
        await waitFor(() => element('store-release-readiness-card-link', scan.id))
      );

      await waitFor(() => expect(window.location.pathname).toBe(scanAddress(scan.id)));

      return { scan, frame: element('store-release-readiness-frame') };
    };

    it('opens the list from a scan the screen moved to, without mounting again', async () => {
      const { scan, frame } = await openScanFromList();
      const pushState = vi.spyOn(window.history, 'pushState');

      await userEvent.click(hostLink);

      await waitFor(() => expect(window.location.pathname).toBe(BASE));

      expect(
        await waitFor(() => element('store-release-readiness-card-link', scan.id))
      ).toBeInTheDocument();

      expect(pushState).toHaveBeenCalledWith(expect.anything(), '', BASE);
      expect(element('store-release-readiness-frame')).toBe(frame);
    });

    it('leaves a click with a modifier to the browser', async () => {
      const { scan } = await openScanFromList();

      const user = userEvent.setup();

      await user.keyboard('{Control>}');
      await user.click(hostLink);
      await user.keyboard('{/Control}');

      expect(window.location.pathname).toBe(scanAddress(scan.id));
      expect(element('store-release-readiness-scan-results')).toBeInTheDocument();
    });

    it('adds no history entry when the list is already open', async () => {
      mockScanList([buildStoreReleaseReadinessScan()]);
      hostIsAt(BASE);

      await mountAsHost();

      await waitFor(() => element('store-release-readiness-frame'));

      const pushState = vi.spyOn(window.history, 'pushState');

      await userEvent.click(hostLink);

      expect(pushState).not.toHaveBeenCalled();
      expect(window.location.pathname).toBe(BASE);
    });
  });

  describe('an upload made through irene reaching analysing', () => {
    /** Answers the scan list and counts the times it is asked for. */
    const countScanListRequests = () => {
      const requests: URL[] = [];

      server.use(
        http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
          requests.push(new URL(request.url));

          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            results: [buildStoreReleaseReadinessScan()],
          });
        })
      );

      return requests;
    };

    /**
     * Opens the screen at `address` with one upload validating, then has the
     * server push that upload on to analysing.
     *
     * @returns The scan list requests made before the push, and all of them.
     */
    const completeUploadAt = async (address: string) => {
      const submission = buildSubmission({ status: ENUMS.SUBMISSION_STATUS.VALIDATING });
      const requests = countScanListRequests();

      server.use(
        http.get(buildAPITestURL(SubmissionEndpoints.list()), () =>
          HttpResponse.json({ count: 1, next: null, previous: null, results: [submission] })
        )
      );

      hostIsAt(address);

      await mountAsHost();

      await waitFor(() => expect(requests.length).toBeGreaterThan(0));
      await waitFor(() => expect(websocketTransport.room).toBeDefined());

      await waitFor(() =>
        expect(
          queryClient.getQueryData<ApiPage<ApiSubmission>>(submissionKeys.inFlight())?.items
        ).toHaveLength(1)
      );

      const requestsBeforeCompletion = requests.length;

      act(() => {
        websocketTransport.emit(WEBSOCKET_EVENTS.modelUpdated, {
          model_name: 'submission',
          data: tagRecordForCaching('submission', {
            ...submission,
            status: ENUMS.SUBMISSION_STATUS.ANALYZING,
          }),
        });
      });

      return { requests, requestsBeforeCompletion };
    };

    it('reads the unfiltered list again', async () => {
      const { requests, requestsBeforeCompletion } = await completeUploadAt(BASE);

      await waitFor(() => expect(requests.length).toBeGreaterThan(requestsBeforeCompletion));
    });

    /* A link or store upload is created downloading, so the validating list never holds it. */
    it('reads the list again for a store upload the server created downloading', async () => {
      const submission = buildSubmission({
        source: ENUMS.SUBMISSION_SOURCE.STORE,
        status: ENUMS.SUBMISSION_STATUS.DOWNLOADING,
      });

      const requests = countScanListRequests();

      hostIsAt(BASE);

      await mountAsHost();

      await waitFor(() => expect(requests.length).toBeGreaterThan(0));
      await waitFor(() => expect(websocketTransport.room).toBeDefined());

      act(() => {
        websocketTransport.emit(WEBSOCKET_EVENTS.modelCreated, {
          model_name: 'submission',
          data: tagRecordForCaching('submission', submission),
        });
      });

      await waitFor(() =>
        expect(
          queryClient.getQueryData<ApiPage<ApiSubmission>>(submissionKeys.inFlight())?.items
        ).toHaveLength(1)
      );

      const requestsBeforeCompletion = requests.length;

      act(() => {
        websocketTransport.emit(WEBSOCKET_EVENTS.modelUpdated, {
          model_name: 'submission',
          data: tagRecordForCaching('submission', {
            ...submission,
            status: ENUMS.SUBMISSION_STATUS.ANALYZING,
          }),
        });
      });

      await waitFor(() => expect(requests.length).toBeGreaterThan(requestsBeforeCompletion));
    });

    it('leaves a filtered list alone', async () => {
      const { requests, requestsBeforeCompletion } = await completeUploadAt(
        `${BASE}?app_platform=${ENUMS.PLATFORM.IOS}`
      );

      await act(() => new Promise((resolve) => setTimeout(resolve, 200)));

      expect(requests.length).toBe(requestsBeforeCompletion);
    });
  });

  it('draws the upsell under its own name', async () => {
    hostIsAt(BASE);

    await mountAsHost('StoreReleaseReadinessUpselling');

    await waitFor(() =>
      expect(element('store-release-readiness-upselling-title')).toHaveTextContent(
        akMT('storeReleaseReadiness.introducing')
      )
    );
  });
});
