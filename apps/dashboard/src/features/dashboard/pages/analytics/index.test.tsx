import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { VulnerabilityEndpoints } from '@irene/api/services/vulnerability/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildAppScan,
  buildRecentIssue,
  buildScanCount,
  buildSession,
  buildVulnerability,
  buildVulnerabilityListResponse,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { server } from '@tests/server';

const ANALYTICS = '/dashboard/analytics';

/* A day inside the span the page opens on, so the calendar always has one to draw. */
const THIS_YEAR = new Date(new Date().getFullYear(), 5, 15).toISOString();

/* The organization is whichever one the page selected, so the id is matched rather than named. */
const SCAN_COUNT_URL = '*/api/organizations/*/scancount';
const APP_SCAN_URL = '*/api/organizations/*/appscan';
const RECENT_ISSUES_URL = '*/api/organizations/*/recent_issues';

/** Answers all three analytics endpoints, and reports what the app scan was asked for. */
const serverHasAnalytics = ({
  scanCount = buildScanCount(),
  appScans = [buildAppScan({ created_on_date: THIS_YEAR })],
  issues = [buildRecentIssue()],
} = {}) => {
  const asked = { appScanSearch: '' };

  server.use(
    http.get(SCAN_COUNT_URL, () => HttpResponse.json(scanCount)),

    http.get(APP_SCAN_URL, ({ request }) => {
      asked.appScanSearch = new URL(request.url).search;

      return HttpResponse.json({ results: appScans });
    }),

    http.get(RECENT_ISSUES_URL, () =>
      HttpResponse.json({ count: issues.length, next: null, previous: null, results: issues })
    )
  );

  return { asked, scanCount, appScans, issues };
};

/** Leaves all three analytics endpoints unanswered, so the page stays on its placeholders. */
const serverIsStillAnswering = () => {
  const neverAnswers = () => new Promise<never>(() => {});

  server.use(
    http.get(SCAN_COUNT_URL, neverAnswers),
    http.get(APP_SCAN_URL, neverAnswers),
    http.get(RECENT_ISSUES_URL, neverAnswers)
  );
};

/** Opens the page and waits for its panels. */
const openAnalytics = async () => {
  renderAtRoute(ANALYTICS);

  await screen.findByText(akMT('analyticsModule.appsScannedOverTime'));
};

/** Waits for text the page renders once a request has answered. */
const expectText = (text: string) =>
  waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());

describe('AnalyticsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockOrganizationFeatures({});
  });

  it('stands at each panel while the figures are still being read', async () => {
    serverIsStillAnswering();

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelector('[data-test-scan-posture-skeleton]')).toBeInTheDocument()
    );

    expect(document.querySelector('[data-test-issues-skeleton]')).toBeInTheDocument();
    expect(document.querySelector('[data-test-chart-skeleton]')).toBeInTheDocument();

    /* The figures themselves are not drawn yet, so nothing stands at a count of zero. */
    expect(document.querySelector('[data-test-stat-tile]')).toBeNull();
    expect(document.querySelector('[data-test-issue-row]')).toBeNull();
  });

  it('stands at the five rows the ranking opens on, so it does not grow into them', async () => {
    serverIsStillAnswering();

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelector('[data-test-issues-skeleton]')).toBeInTheDocument()
    );

    expect(document.querySelectorAll('[data-test-issues-skeleton] li')).toHaveLength(5);
    expect(document.querySelectorAll('[data-test-stat-tile-skeleton]')).toHaveLength(5);
  });

  it('renders a panel for each figure the page reports', async () => {
    serverHasAnalytics();

    await openAnalytics();

    await expectText(akMT('analyticsModule.appsScannedOverTime'));
    await expectText(akMT('analyticsModule.mostFoundIssues'));

    await waitFor(() =>
      expect(document.querySelector('[data-test-scan-posture]')).toBeInTheDocument()
    );

    /* The total and the four kinds of scan are read as tiles, not as a panel of their own. */
    expect(document.querySelectorAll('[data-test-stat-tile]')).toHaveLength(5);
  });

  it('gives every kind of scan a tile with its own count', async () => {
    const { scanCount } = serverHasAnalytics();

    await openAnalytics();

    await expectText(akMT('analyticsModule.sast'));
    await expectText(akMT('analyticsModule.dast'));

    /* Four kinds of scan, and the total they sit beside. */
    await waitFor(() => expect(document.querySelectorAll('[data-test-stat-tile]')).toHaveLength(5));

    /*
      Read off the tiles rather than the document: two kinds of scan may run to
      the same count, and a figure looked up by its text alone would then match
      the pair of them.
    */
    const counted = [...document.querySelectorAll('[data-test-stat-tile-value]')].map(
      (tile) => tile.textContent
    );

    expect(counted).toStrictEqual([
      scanCount.total_scan_count.toLocaleString(),
      scanCount.static_scan_count.toLocaleString(),
      scanCount.dynamic_scan_count.toLocaleString(),
      scanCount.api_scan_count.toLocaleString(),
      scanCount.manual_scan_count.toLocaleString(),
    ]);
  });

  it('leads with the total, and splits it by platform', async () => {
    const { scanCount } = serverHasAnalytics();

    await openAnalytics();

    /*
      Read off the first tile rather than the document: the factory draws each
      count independently, and a total that happens to equal one of the four
      kinds would make a lookup by text alone match the pair of them.
    */
    await waitFor(() =>
      expect(document.querySelector('[data-test-stat-tile-value]')).toHaveTextContent(
        scanCount.total_scan_count.toLocaleString()
      )
    );

    await waitFor(() =>
      expect(document.querySelector('[data-test-platform-split]')).toBeInTheDocument()
    );
  });

  it('draws the scan activity as a calendar of days', async () => {
    serverHasAnalytics();

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelector('[data-test-scan-activity]')).toBeInTheDocument()
    );
  });

  it('says nothing has been scanned rather than drawing an empty split', async () => {
    serverHasAnalytics({
      scanCount: buildScanCount({
        total_scan_count: 0,
        total_android_scan_count: 0,
        total_ios_scan_count: 0,
      }),
    });

    await openAnalytics();

    await expectText(akMT('analyticsModule.nothingScannedYet'));
  });

  it('asks for the apps scanned over a range, which it opens with', async () => {
    const { asked } = serverHasAnalytics();

    await openAnalytics();

    await waitFor(() => expect(asked.appScanSearch).toContain('start_date='));

    expect(asked.appScanSearch).toContain('end_date=');
  });

  it('says nothing was scanned in a range the server reports none for', async () => {
    serverHasAnalytics({ appScans: [] });

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-analytics-empty]').length).toBeGreaterThan(0)
    );

    expect(document.querySelector('[data-test-analytics-empty]')).toHaveTextContent(
      akMT('analyticsModule.nothingScannedInRange')
    );
  });

  it('names the issues it was given from the catalogue', async () => {
    const vulnerability = buildVulnerability({ types: [ENUMS.VULNERABILITY_TYPE.STATIC] });

    server.use(
      http.get(`*/${VulnerabilityEndpoints.list()}`, () =>
        HttpResponse.json(buildVulnerabilityListResponse([vulnerability]))
      )
    );

    serverHasAnalytics({
      issues: [buildRecentIssue({ id: vulnerability.id, vulnerability: vulnerability.id })],
    });

    await openAnalytics();

    await expectText(vulnerability.name);

    await waitFor(() => expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(1));
  });

  /** Seeds a ranking of named vulnerabilities, all found by the same kind of scan. */
  const serverHasIssues = (
    names: string[],
    types: number[] = [ENUMS.VULNERABILITY_TYPE.STATIC]
  ) => {
    const vulnerabilities = names.map((name) => buildVulnerability({ name, types }));

    server.use(
      http.get(`*/${VulnerabilityEndpoints.list()}`, () =>
        HttpResponse.json(buildVulnerabilityListResponse(vulnerabilities))
      )
    );

    return serverHasAnalytics({
      issues: vulnerabilities.map((vulnerability, place) =>
        buildRecentIssue({
          id: vulnerability.id,
          vulnerability: vulnerability.id,
          count: (names.length - place) * 10,
        })
      ),
    });
  };

  it('ranks only the top five issues until the rest are asked for', async () => {
    serverHasIssues(['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']);

    await openAnalytics();

    await waitFor(() => expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(5));

    await expectText(akMT('analyticsModule.showingOfTotal', { shown: 5, total: 7 }));

    await userEvent.click(
      screen.getByRole('button', { name: akMT('analyticsModule.showAllIssues', { count: 7 }) })
    );

    expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(7);

    await userEvent.click(
      screen.getByRole('button', { name: akMT('analyticsModule.showTopOnly', { count: 5 }) })
    );

    expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(5);
  });

  it('leaves the toggle out when the ranking already fits', async () => {
    serverHasIssues(['One', 'Two']);

    await openAnalytics();

    await waitFor(() => expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(2));

    expect(document.querySelector('[data-test-issues-toggle]')).not.toBeInTheDocument();
  });

  it('chips the one kind of scan rather than offering a choice of one', async () => {
    serverHasIssues(['One', 'Two']);

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-issue-filter-pill]')).toHaveLength(1)
    );

    await expectText(akMT('analyticsModule.scanTypeWithCount', { type: akMT('static'), count: 2 }));

    /* Nothing to filter down to, so the chip is a label rather than a control. */
    expect(document.querySelector('[data-test-issue-filter-pill]')).toBeDisabled();
  });

  it('gives every row the kinds of scan that find it', async () => {
    const vulnerability = buildVulnerability({
      name: 'Found twice over',
      types: [ENUMS.VULNERABILITY_TYPE.STATIC, ENUMS.VULNERABILITY_TYPE.API],
    });

    server.use(
      http.get(`*/${VulnerabilityEndpoints.list()}`, () =>
        HttpResponse.json(buildVulnerabilityListResponse([vulnerability]))
      )
    );

    serverHasAnalytics({
      issues: [buildRecentIssue({ id: vulnerability.id, vulnerability: vulnerability.id })],
    });

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-issue-scan-type]')).toHaveLength(2)
    );

    await expectText(akMT('analyticsModule.scanType'));
  });

  /** Seeds a ranking that mixes kinds of scan, so the filters are offered. */
  const serverHasMixedIssues = () => {
    const vulnerabilities = [
      buildVulnerability({ name: 'Zebra static', types: [ENUMS.VULNERABILITY_TYPE.STATIC] }),
      buildVulnerability({ name: 'Alpha static', types: [ENUMS.VULNERABILITY_TYPE.STATIC] }),
      buildVulnerability({ name: 'Middle dynamic', types: [ENUMS.VULNERABILITY_TYPE.DYNAMIC] }),
    ];

    server.use(
      http.get(`*/${VulnerabilityEndpoints.list()}`, () =>
        HttpResponse.json(buildVulnerabilityListResponse(vulnerabilities))
      )
    );

    return serverHasAnalytics({
      issues: vulnerabilities.map((vulnerability, place) =>
        buildRecentIssue({
          id: vulnerability.id,
          vulnerability: vulnerability.id,
          count: (vulnerabilities.length - place) * 10,
        })
      ),
    });
  };

  /** The names the ranking is showing, in the order it shows them. */
  const shownIssueNames = () =>
    [...document.querySelectorAll('[data-test-issue-name]')].map((row) => row.textContent);

  it('offers a filter per kind of scan, counted over the whole ranking', async () => {
    serverHasMixedIssues();

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-issue-filter-pill]')).toHaveLength(3)
    );

    await expectText(akMT('analyticsModule.allIssuesWithCount', { count: 3 }));
    await expectText(akMT('analyticsModule.scanTypeWithCount', { type: akMT('static'), count: 2 }));

    await expectText(
      akMT('analyticsModule.scanTypeWithCount', { type: akMT('dynamic'), count: 1 })
    );
  });

  it('keeps only the chosen kind of scan in the ranking', async () => {
    serverHasMixedIssues();

    await openAnalytics();

    await waitFor(() => expect(shownIssueNames()).toHaveLength(3));

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('analyticsModule.scanTypeWithCount', { type: akMT('dynamic'), count: 1 }),
      })
    );

    expect(shownIssueNames()).toEqual(['Middle dynamic']);
  });

  it('numbers the filtered ranking from one again', async () => {
    serverHasMixedIssues();

    await openAnalytics();

    await waitFor(() => expect(shownIssueNames()).toHaveLength(3));

    /* Third in the whole ranking, and first once only dynamic issues are read. */
    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('analyticsModule.scanTypeWithCount', { type: akMT('dynamic'), count: 1 }),
      })
    );

    const [row] = document.querySelectorAll('[data-test-issue-row]');

    expect(row.firstElementChild).toHaveTextContent('1');
  });

  it('collapses the ranking again when a filter re-ranks it', async () => {
    serverHasIssues(
      ['One', 'Two', 'Three', 'Four', 'Five', 'Six'],
      [ENUMS.VULNERABILITY_TYPE.STATIC, ENUMS.VULNERABILITY_TYPE.DYNAMIC]
    );

    await openAnalytics();

    await waitFor(() => expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(5));

    await userEvent.click(
      screen.getByRole('button', { name: akMT('analyticsModule.showAllIssues', { count: 6 }) })
    );

    expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(6);

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('analyticsModule.scanTypeWithCount', { type: akMT('static'), count: 6 }),
      })
    );

    expect(document.querySelectorAll('[data-test-issue-row]')).toHaveLength(5);
  });

  it('orders the ranking by name when that order is chosen', async () => {
    serverHasMixedIssues();

    await openAnalytics();

    await waitFor(() => expect(shownIssueNames()).toHaveLength(3));

    expect(shownIssueNames()).toEqual(['Zebra static', 'Alpha static', 'Middle dynamic']);

    await userEvent.click(document.querySelector('[data-test-issue-sort-trigger]') as HTMLElement);

    await userEvent.click(await screen.findByText(akMT('analyticsModule.sortByName')));

    await waitFor(() =>
      expect(shownIssueNames()).toEqual(['Alpha static', 'Middle dynamic', 'Zebra static'])
    );
  });

  it('lifts the figures out of the activity summary and leaves the words muted', async () => {
    serverHasAnalytics({
      appScans: [buildAppScan({ created_on_date: THIS_YEAR, file_count: '7' })],
    });

    await openAnalytics();

    const summary = await waitFor(() => {
      const line = document.querySelector('[data-test-activity-summary]');

      expect(line).toBeInTheDocument();

      return line as HTMLElement;
    });

    /* The count and the busiest day are emphasised; the span and the words are not. */
    const emphasised = [...summary.querySelectorAll('b')].map((part) => part.textContent);

    expect(emphasised).toHaveLength(2);
    expect(emphasised[0]).toBe('7');
    expect(summary).toHaveTextContent('Busiest day:');
  });

  it('says what the shading of a day means', async () => {
    serverHasAnalytics();

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelector('[data-test-activity-scale]')).toBeInTheDocument()
    );

    await expectText(akMT('analyticsModule.less'));
    await expectText(akMT('analyticsModule.more'));
  });

  it('says nothing has been scanned when no kind of scan has run', async () => {
    serverHasAnalytics({
      scanCount: buildScanCount({
        static_scan_count: 0,
        dynamic_scan_count: 0,
        api_scan_count: 0,
        manual_scan_count: 0,
      }),
    });

    await openAnalytics();

    await waitFor(() =>
      expect(document.querySelector('[data-test-scan-coverage]')).not.toBeInTheDocument()
    );
  });

  it('says no issues were found when the server reports none', async () => {
    serverHasAnalytics({ issues: [] });

    await openAnalytics();

    await expectText(akMT('analyticsModule.noIssuesFound'));
  });

  it('reads the apps scanned again when the range is set from a shortcut', async () => {
    const { asked } = serverHasAnalytics();

    await openAnalytics();

    await waitFor(() => expect(asked.appScanSearch).toContain('start_date='));

    const opened = asked.appScanSearch;
    const trigger = document.querySelector('[data-test-date-range-picker-trigger]');

    await userEvent.click(trigger as HTMLElement);

    const shortcut = await screen.findByText(akMT('analyticsModule.last3Months'));

    await userEvent.click(shortcut);

    await waitFor(() => expect(asked.appScanSearch).not.toBe(opened));
  });
});
