import { faker } from '@faker-js/faker';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  StoreReleaseReadinessEndpoints,
  type ApiStoreReleaseReadinessScan,
} from '@irene/api/services/store-release-readiness';

import { queryClient } from '@irene/api';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildServerConfiguration,
  buildSession,
  buildStoreReleaseReadinessScan,
} from '@tests/factories';

import { storeReleaseReadinessKeys } from '@/features/store-release-readiness/queries/store-release-readiness';
import { formatScanDate } from '@/features/store-release-readiness/utils/scan';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const LIST = '/dashboard/store-release-readiness';
const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;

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

/** Whether any element carries a `data-test-*` attribute. */
const exists = (name: string) => document.querySelector(`[data-test-${name}]`) !== null;

/**
 * Answers the scan list with these scans and records every request made for it.
 *
 * @param scans - The scans on the page answered.
 * @param count - How many scans there are across every page.
 * @returns The URLs asked for, in order.
 */
const mockScanList = (scans: ApiStoreReleaseReadinessScan[], count = scans.length) => {
  const requests: URL[] = [];

  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
      requests.push(new URL(request.url));

      return HttpResponse.json({ count, next: null, previous: null, results: scans });
    })
  );

  return requests;
};

describe('store release readiness list', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ store_release_readiness: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.useRealTimers();
  });

  it('holds the grid with six card placeholders until the scans arrive', async () => {
    mockScanList([buildStoreReleaseReadinessScan()]);

    await renderAtRoute(LIST);

    const loading = element('store-release-readiness-list-loading');

    expect(loading).toHaveAttribute('aria-busy', 'true');

    expect(
      loading.querySelectorAll('[data-test-store-release-readiness-card-skeleton]')
    ).toHaveLength(6);

    expect(await screen.findByText(akMT('storeReleaseReadiness.pageTitle'))).toBeInTheDocument();

    await waitFor(() => expect(exists('store-release-readiness-list-loading')).toBe(false));
  });

  it('shows the upload prompt when the organization has no scans', async () => {
    mockScanList([]);

    await renderAtRoute(LIST);

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.listEmptyHeader'))
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('storeReleaseReadiness.listEmptyDescription'))
    ).toBeInTheDocument();

    expect(screen.queryByText(akMT('noResultsFound'))).not.toBeInTheDocument();
  });

  it('says no results when a filter matches nothing', async () => {
    mockScanList([]);

    await renderAtRoute(`${LIST}?app_platform=1`);

    expect(await screen.findByText(akMT('noResultsFound'))).toBeInTheDocument();
    expect(screen.getByText(akMT('tryAdjustingFilter'))).toBeInTheDocument();

    expect(
      screen.queryByText(akMT('storeReleaseReadiness.listEmptyHeader'))
    ).not.toBeInTheDocument();
  });

  it('renders a card for each scan with its verdict and counts', async () => {
    const scans = [
      buildStoreReleaseReadinessScan({ status: STATUS.COMPLETED }),
      buildStoreReleaseReadinessScan({ status: STATUS.COMPLETED }),
    ];

    mockScanList(scans);

    await renderAtRoute(LIST);

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-store-release-readiness-card]')).toHaveLength(2)
    );

    scans.forEach((scan) => {
      const card = element('store-release-readiness-card-id', scan.id);

      expect(element('store-release-readiness-card-link', scan.id)).toHaveAttribute(
        'href',
        `${LIST}/scan-results/${scan.id}`
      );

      expect(
        within(card).getByText(scan.verdict_display, {
          selector: '[data-test-store-release-readiness-risk-chip] *',
        })
      ).toBeInTheDocument();

      expect(
        card.querySelector('[data-test-store-release-readiness-package-name]')
      ).toHaveTextContent(scan.package_name);

      expect(
        card.querySelector('[data-test-store-release-readiness-summary-failed-row]')
      ).toHaveTextContent(String(scan.failed_count));

      expect(
        card.querySelector('[data-test-store-release-readiness-summary-passed-row]')
      ).toHaveTextContent(String(scan.passed_count));

      expect(within(card).getByText(akMT('completed'))).toBeInTheDocument();
    });
  });

  it('shows a pending verdict chip for a scan with no verdict yet', async () => {
    const scan = buildStoreReleaseReadinessScan({
      status: STATUS.IN_PROGRESS,
      verdict: ENUMS.STORE_RELEASE_VERDICT.UNKNOWN,
    });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    const card = await waitFor(() => element('store-release-readiness-card-id', scan.id));

    expect(within(card).getByText(scan.verdict_display)).toBeInTheDocument();
    expect(card.querySelector('[data-test-store-release-readiness-risk-chip-icon]')).not.toBeNull();
  });

  it('explains a verdict when its risk chip is hovered', async () => {
    const scan = buildStoreReleaseReadinessScan({
      status: STATUS.COMPLETED,
      verdict: ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK,
    });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    const chip = await waitFor(() => element('store-release-readiness-verdict-note'));

    expect(chip).toHaveAttribute('data-test-store-release-readiness-risk-chip');

    expect(
      chip.querySelector('[data-test-store-release-readiness-verdict-note-icon]')
    ).not.toBeNull();

    await userEvent.hover(chip);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      akMT('storeReleaseReadiness.verdictNote')
    );

    expect(element('store-release-readiness-verdict-note-tooltipContent')).toHaveTextContent(
      akMT('storeReleaseReadiness.verdictNote')
    );

    expect(chip).toHaveAccessibleDescription(akMT('storeReleaseReadiness.verdictNote'));
  });

  it('explains a verdict when its risk chip takes keyboard focus', async () => {
    const scan = buildStoreReleaseReadinessScan({
      status: STATUS.COMPLETED,
      verdict: ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK,
    });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    const chip = await waitFor(() => element('store-release-readiness-verdict-note'));

    expect(chip).toHaveAttribute('tabindex', '0');

    act(() => chip.focus());

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      akMT('storeReleaseReadiness.verdictNote')
    );
  });

  it('shows when a scan was created on hover of its date icon', async () => {
    const createdAt = faker.date.past();
    const scan = buildStoreReleaseReadinessScan({ created_at: createdAt.toISOString() });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    const dateIcon = await waitFor(() => element('store-release-readiness-release-date'));
    const date = formatScanDate(createdAt);

    expect(dateIcon).toHaveAccessibleName(date);

    await userEvent.hover(dateIcon);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(date);
  });

  it('adds no verdict note to a scan with no verdict yet', async () => {
    const scan = buildStoreReleaseReadinessScan({
      status: STATUS.IN_PROGRESS,
      verdict: ENUMS.STORE_RELEASE_VERDICT.UNKNOWN,
    });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    const chip = await waitFor(() => element('store-release-readiness-risk-chip'));

    expect(exists('store-release-readiness-verdict-note')).toBe(false);
    expect(exists('store-release-readiness-verdict-note-icon')).toBe(false);
    expect(chip).not.toHaveAttribute('tabindex');
  });

  it('shows a loader in the passed and untested rows while a scan is partial', async () => {
    const scan = buildStoreReleaseReadinessScan({ status: STATUS.PARTIAL });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    await screen.findByText(akMT('storeReleaseReadiness.partialStatus'));

    expect(element('store-release-readiness-summary-passed-loader')).toBeInTheDocument();
    expect(element('store-release-readiness-summary-untested-loader')).toBeInTheDocument();

    expect(element('store-release-readiness-summary-failed-row')).toHaveTextContent(
      String(scan.failed_count)
    );
  });

  it('marks the passed count when some checks were overridden', async () => {
    const scan = buildStoreReleaseReadinessScan({
      status: STATUS.COMPLETED,
      overridden_count: faker.number.int({ min: 2, max: 9 }),
    });

    mockScanList([scan]);

    await renderAtRoute(LIST);

    expect(
      await screen.findByRole('img', {
        name: akMT('storeReleaseReadiness.summaryOverrideMessage', {
          overriddenCount: scan.overridden_count,
        }),
      })
    ).toBeInTheDocument();
  });

  it('asks for the next page with offset 12', async () => {
    const requests = mockScanList(
      Array.from({ length: 12 }, () => buildStoreReleaseReadinessScan()),
      30
    );

    await renderAtRoute(LIST);

    await userEvent.click(await screen.findByRole('button', { name: akMT('next') }));

    await waitFor(() => expect(requests.at(-1)?.searchParams.get('offset')).toBe('12'));

    expect(requests.at(-1)?.searchParams.get('limit')).toBe('12');
  });

  it('starts again from the first page when the page size changes', async () => {
    const requests = mockScanList(
      Array.from({ length: 12 }, () => buildStoreReleaseReadinessScan()),
      60
    );

    const { router } = await renderAtRoute(`${LIST}?app_offset=24`);

    await userEvent.click(await screen.findByRole('combobox', { name: akMT('recordPerPage') }));
    await userEvent.click(await screen.findByRole('option', { name: '24' }));

    await waitFor(() => expect(requests.at(-1)?.searchParams.get('limit')).toBe('24'));

    expect(requests.at(-1)?.searchParams.get('offset')).toBe('0');
    expect(router.state.location.search).toEqual({ app_limit: 24 });
  });

  it('waits half a second after typing before searching', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const query = faker.string.alpha(6);
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    await renderAtRoute(`${LIST}?app_offset=12`);

    await user.type(await screen.findByRole('textbox', { name: akMT('searchQuery') }), query);

    await act(async () => void vi.advanceTimersByTime(400));

    expect(requests.some((request) => request.searchParams.has('search'))).toBe(false);

    await act(async () => void vi.advanceTimersByTime(500));

    await waitFor(() =>
      expect(requests.filter((request) => request.searchParams.has('search'))).toHaveLength(1)
    );

    const searched = requests.find((request) => request.searchParams.has('search'));

    expect(searched?.searchParams.get('search')).toBe(query);
    expect(searched?.searchParams.get('offset')).toBe('0');
  });

  it('clears the search at once from the clear button', async () => {
    const query = faker.string.alpha(6);
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    const { router } = await renderAtRoute(`${LIST}?app_query=${query}`);

    const input = await screen.findByRole('textbox', { name: akMT('searchQuery') });

    expect(input).toHaveValue(query);

    await userEvent.click(screen.getByRole('button', { name: akMT('clear') }));

    await waitFor(() => expect(router.state.location.search).toEqual({}));

    expect(input).toHaveValue('');
    expect(requests.at(-1)?.searchParams.has('search')).toBe(false);
    expect(screen.queryByRole('button', { name: akMT('clear') })).not.toBeInTheDocument();
  });

  it('narrows the list to one platform from the first page', async () => {
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    const { router } = await renderAtRoute(`${LIST}?app_offset=12`);

    expect(screen.queryByText(akMT('clearFilter'))).not.toBeInTheDocument();

    await userEvent.click(element('store-release-readiness-platform-select'));
    await userEvent.click(await screen.findByRole('option', { name: akMT('ios') }));

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get('platform')).toBe(String(ENUMS.PLATFORM.IOS))
    );

    expect(requests.at(-1)?.searchParams.get('offset')).toBe('0');
    expect(router.state.location.search).toEqual({ app_platform: ENUMS.PLATFORM.IOS });
    expect(element('store-release-readiness-platform-select')).toHaveTextContent(akMT('ios'));
    expect(screen.getByText(akMT('clearFilter'))).toBeInTheDocument();
  });

  it('narrows the list to one rejection risk', async () => {
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    await renderAtRoute(LIST);

    await userEvent.click(element('store-release-readiness-rejection-risk-select'));
    await userEvent.click(await screen.findByRole('option', { name: akMT('high') }));

    await waitFor(() =>
      expect(requests.at(-1)?.searchParams.get('verdict')).toBe(
        String(ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK)
      )
    );
  });

  it('clears platform and risk but keeps the search', async () => {
    const query = faker.string.alpha(6);
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    const { router } = await renderAtRoute(
      `${LIST}?app_query=${query}&app_platform=${ENUMS.PLATFORM.ANDROID}&app_rejection_risk=${ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK}`
    );

    await userEvent.click(await screen.findByText(akMT('clearFilter')));

    await waitFor(() => expect(router.state.location.search).toEqual({ app_query: query }));

    const last = requests.at(-1);

    expect(last?.searchParams.get('search')).toBe(query);
    expect(last?.searchParams.has('platform')).toBe(false);
    expect(last?.searchParams.has('verdict')).toBe(false);
    expect(screen.queryByText(akMT('clearFilter'))).not.toBeInTheDocument();
  });

  it('falls back to defaults on a malformed URL', async () => {
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    await renderAtRoute(`${LIST}?app_limit=abc&app_platform=7`);

    await waitFor(() => expect(requests).toHaveLength(1));

    expect(requests[0].searchParams.get('limit')).toBe('12');
    expect(requests[0].searchParams.has('platform')).toBe(false);
    expect(element('store-release-readiness-platform-select')).toHaveTextContent(akMT('all'));
    expect(screen.queryByText(akMT('clearFilter'))).not.toBeInTheDocument();
  });

  it('keeps a numeric search from an older link', async () => {
    const query = faker.number.int({ min: 100, max: 99999 });
    const requests = mockScanList([buildStoreReleaseReadinessScan()]);

    await renderAtRoute(`${LIST}?app_query=${query}`);

    await waitFor(() => expect(requests).toHaveLength(1));

    expect(requests[0].searchParams.get('search')).toBe(String(query));

    expect(await screen.findByRole('textbox', { name: akMT('searchQuery') })).toHaveValue(
      String(query)
    );
  });

  it('keeps the cards shown when a later page fails to load', async () => {
    const scans = Array.from({ length: 12 }, () => buildStoreReleaseReadinessScan());

    /* A 5xx is otherwise retried with a back-off, which is what made this slow under load. */
    queryClient.setQueryDefaults(storeReleaseReadinessKeys.scans(), { retry: false });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '0'
          ? HttpResponse.json({ count: 30, next: null, previous: null, results: scans })
          : HttpResponse.json(null, { status: 500 })
      )
    );

    try {
      await renderAtRoute(LIST);

      await userEvent.click(await screen.findByRole('button', { name: akMT('next') }));

      /* The failure reaches the toast after a render, a click and a request, which a busy run slows. */
      expect(
        await screen.findByText(akMT('pleaseTryAgain'), {}, { timeout: 3000 })
      ).toBeInTheDocument();

      expect(element('store-release-readiness-card-id', scans[0].id)).toBeInTheDocument();

      expect(
        screen.queryByText(akMT('storeReleaseReadiness.listEmptyHeader'))
      ).not.toBeInTheDocument();
    } finally {
      /* The client is shared by every file, and clearing its cache keeps its defaults. */
      queryClient.setQueryDefaults(storeReleaseReadinessKeys.scans(), {});
    }
  });

  it('does not ask again for a scan still in progress', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const requests = mockScanList([buildStoreReleaseReadinessScan({ status: STATUS.IN_PROGRESS })]);

    await renderAtRoute(LIST);

    expect(await screen.findByText(akMT('inProgress'))).toBeInTheDocument();
    expect(element('store-release-readiness-header-loader')).toBeInTheDocument();

    await act(async () => void vi.advanceTimersByTime(5000));

    expect(requests).toHaveLength(1);
  });

  it('offers to try again when the first page cannot be read, rather than the upload prompt', async () => {
    const scan = buildStoreReleaseReadinessScan();
    const answer = { fails: true };

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        answer.fails
          ? HttpResponse.json(null, { status: 500 })
          : HttpResponse.json({ count: 1, next: null, previous: null, results: [scan] })
      )
    );

    await renderAtRoute(LIST);

    const panel = await waitFor(() => element('store-release-readiness-list-error'));

    expect(panel).toHaveTextContent(akMT('somethingWentWrong'));

    expect(
      screen.queryByText(akMT('storeReleaseReadiness.listEmptyHeader'))
    ).not.toBeInTheDocument();

    answer.fails = false;

    await userEvent.click(within(panel).getByRole('button', { name: akMT('retry') }));

    expect(
      await waitFor(() => element('store-release-readiness-card-id', scan.id))
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-list-error')).toBe(false);
  });

  it('counts the scans by name under the cards', async () => {
    const scans = Array.from({ length: 12 }, () => buildStoreReleaseReadinessScan());

    mockScanList(scans, 30);

    await renderAtRoute(LIST);

    expect(
      await screen.findByText(
        akMT('paginationRange', { start: 1, end: 12, total: 30, label: akMT('scans') })
      )
    ).toBeInTheDocument();
  });

  it('tells the user when the list cannot be read', async () => {
    const detail = faker.lorem.sentence();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json({ detail }, { status: 400 })
      )
    );

    await renderAtRoute(LIST);

    expect(await screen.findByText(detail)).toBeInTheDocument();
  });

  it('falls back to a generic message when the failure says nothing', async () => {
    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(null, { status: 403 })
      )
    );

    await renderAtRoute(LIST);

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});
