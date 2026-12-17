import { faker } from '@faker-js/faker';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  StoreReleaseReadinessEndpoints,
  type ApiStoreReleaseReadinessScan,
} from '@irene/api/services/store-release-readiness';

import { FileEndpoints, type ApiFile } from '@irene/api/services/file';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildFile,
  buildServerConfiguration,
  buildSession,
  buildStoreReleaseReadinessReport,
  buildStoreReleaseReadinessScan,
  buildStoreReleaseReadinessScanFinding,
} from '@tests/factories';

import { formatScanDate } from '@/features/store-release-readiness/utils/scan';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const STATUS = ENUMS.STORE_RELEASE_SCAN_STATUS;
const SEVERITY = ENUMS.STORE_RELEASE_FINDING_SEVERITY;

/** The scan page's address. */
const pageOf = (scanId: number | string, query = '') =>
  `/dashboard/store-release-readiness/scan-results/${scanId}${query}`;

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

/** The ids of the assessment rows, in the order shown. */
const rowIds = () =>
  [...document.querySelectorAll('[data-test-store-release-readiness-assessment-policy-cell]')].map(
    (cell) => cell.getAttribute('data-test-store-release-readiness-assessment-policy-cell')
  );

/**
 * Answers the scan and its file.
 *
 * @param overrides - What the scan must be for the test.
 * @returns The scan and file answered.
 */
const mockScan = (overrides: Partial<ApiStoreReleaseReadinessScan> = {}) => {
  const scan = buildStoreReleaseReadinessScan(overrides);
  const file: ApiFile = buildFile({ id: scan.file });

  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
      HttpResponse.json(scan)
    ),
    http.get(buildAPITestURL(FileEndpoints.file(scan.file)), () => HttpResponse.json(file))
  );

  return { scan, file };
};

/** Renders a completed scan with these findings, and waits for its table. */
const renderAssessment = async (findings: ApiStoreReleaseReadinessScan['findings'], query = '') => {
  const { scan } = mockScan({ status: STATUS.COMPLETED, findings });
  const rendered = await renderAtRoute(pageOf(scan.id, query));

  await screen.findByRole('heading', { name: akMT('storeReleaseReadiness.assessmentResults') });

  return { scan, ...rendered };
};

describe('store release readiness scan results', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ store_release_readiness: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('shows the skeleton until the scan arrives', async () => {
    const { scan } = mockScan();

    await renderAtRoute(pageOf(scan.id));

    expect(element('store-release-readiness-scan-results-skeleton')).toBeInTheDocument();

    expect(
      await screen.findByText(scan.file_name, {
        selector: '[data-test-store-release-readiness-scan-summary-app-name]',
      })
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-scan-results-skeleton')).toBe(false);
  });

  it('leads back to the list of scans from the trail above the page', async () => {
    window.sessionStorage.clear();

    const { scan } = mockScan();

    await renderAtRoute(pageOf(scan.id));

    await screen.findByText(scan.package_name);

    expect(element('breadcrumb-link')).toHaveTextContent(akMT('storeReleaseReadiness.title'));

    expect(element('breadcrumb-link')).toHaveAttribute(
      'href',
      '/dashboard/store-release-readiness'
    );
  });

  it('returns to the list with a message when the scan cannot be read', async () => {
    const scanId = faker.number.int({ min: 1, max: 9999 });
    const detail = faker.lorem.sentence();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scanId)), () =>
        HttpResponse.json({ detail }, { status: 404 })
      ),
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
      )
    );

    const { router } = await renderAtRoute(pageOf(scanId));

    expect(await screen.findByText(detail)).toBeInTheDocument();

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/dashboard/store-release-readiness')
    );

    /* The unreadable scan's address is replaced, so Back does not return to it. */
    expect(router.history.length).toBe(1);
  });

  it('falls back to a generic message when the failure says nothing', async () => {
    const scanId = faker.number.int({ min: 1, max: 9999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scanId)), () =>
        HttpResponse.json(null, { status: 403 })
      ),
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
      )
    );

    await renderAtRoute(pageOf(scanId));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('sums up several chosen categories as the first and how many more', async () => {
    const [first, second] = faker.helpers
      .uniqueArray(() => faker.lorem.word(), 2)
      .sort((a, b) => a.localeCompare(b));

    await renderAssessment(
      [
        buildStoreReleaseReadinessScanFinding({ category: first }),
        buildStoreReleaseReadinessScanFinding({ category: second }),
      ],
      `?categories=${encodeURIComponent(JSON.stringify([second, first]))}`
    );

    expect(element('store-release-readiness-category-filter')).toHaveTextContent(`${first} + 1`);

    expect(rowIds()).toHaveLength(2);
  });

  it('shows no name for a scan with neither a file name nor a package name', async () => {
    const { scan } = mockScan({ file_name: '', package_name: '' });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(String(scan.file), {
        selector: '[data-test-store-release-readiness-scan-summary-release-id]',
      })
    ).toBeInTheDocument();

    expect(element('store-release-readiness-scan-summary-app-name')).toBeEmptyDOMElement();
    expect(element('store-release-readiness-scan-summary-package-name')).toBeEmptyDOMElement();
  });

  it('shows only the failure panel for a failed scan', async () => {
    const { scan } = mockScan({ status: STATUS.FAILED });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.scanFailedHeading'))
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('storeReleaseReadiness.scanFailedDescription'))).toBeVisible();
    expect(exists('store-release-readiness-scan-summary-app-name')).toBe(true);
    expect(exists('store-release-readiness-scan-results-details')).toBe(false);
    expect(exists('store-release-readiness-scan-results-assessment')).toBe(false);
  });

  it('shows the not-started panel and no table for a scan not started', async () => {
    const { scan } = mockScan({ status: STATUS.NOT_STARTED });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.scanNotStartedHeading'))
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-scan-results-details')).toBe(true);
    expect(exists('store-release-readiness-scan-results-assessment')).toBe(false);
    expect(exists('store-release-readiness-scan-results-assessment-table')).toBe(false);
  });

  it('shows the assessment as still running, with loaders for the counts to come', async () => {
    const { scan } = mockScan({ status: STATUS.IN_PROGRESS });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.assessmentInProgressHeading'))
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-scan-summary-status-loader')).toBe(true);

    expect(
      within(element('store-release-readiness-scan-results-details-metric', 'failed')).getByText(
        String(scan.failed_count)
      )
    ).toBeInTheDocument();

    expect(
      within(element('store-release-readiness-scan-results-details-metric', 'passed')).queryByText(
        String(scan.passed_count)
      )
    ).not.toBeInTheDocument();

    expect(exists('store-release-readiness-scan-results-assessment')).toBe(false);
  });

  it('shows the rejection risk and counts of a completed scan', async () => {
    const { scan } = mockScan({
      status: STATUS.COMPLETED,
      verdict: ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK,
    });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.rejectionRiskChipHigh'))
    ).toBeInTheDocument();

    expect(
      element('store-release-readiness-scan-results-details-metric', 'blocker')
    ).toHaveTextContent(String(scan.blocker_count));

    expect(
      element('store-release-readiness-scan-results-details-metric', 'passed')
    ).toHaveTextContent(String(scan.passed_count));

    expect(
      element('store-release-readiness-scan-results-details-metric', 'untested')
    ).toHaveTextContent(String(scan.untested_count));
  });

  it('heads the scan results with how many checks the scan runs, and nests blockers and warnings under failed', async () => {
    const { scan } = mockScan({ status: STATUS.COMPLETED });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await waitFor(() => element('store-release-readiness-scan-results-details-checks-count'))
    ).toHaveTextContent(
      akMT('storeReleaseReadiness.summaryChecksCount', { count: scan.total_checks })
    );

    const failed = element('store-release-readiness-scan-results-details-metric', 'failed');

    expect(failed).toHaveTextContent(akMT('failed'));
    expect(failed).toHaveTextContent(String(scan.failed_count));

    expect(
      element('store-release-readiness-scan-results-details-metric', 'warning')
    ).toHaveTextContent(`${akMT('storeReleaseReadiness.summaryWarnings')}${scan.warning_count}`);
  });

  it('marks the passed count where checks were overridden to pass', async () => {
    const { scan } = mockScan({
      status: STATUS.COMPLETED,
      overridden_count: faker.number.int({ min: 1, max: 5 }),
    });

    await renderAtRoute(pageOf(scan.id));

    const passed = await waitFor(() =>
      element('store-release-readiness-scan-results-details-metric', 'passed')
    );

    expect(
      within(passed).getByRole('img', {
        name: akMT('storeReleaseReadiness.summaryOverrideMessage', {
          overriddenCount: scan.overridden_count,
        }),
      })
    ).toBeInTheDocument();
  });

  it('leaves the check total out while the scan runs', async () => {
    const { scan } = mockScan({ status: STATUS.IN_PROGRESS });

    await renderAtRoute(pageOf(scan.id));

    await waitFor(() => element('store-release-readiness-scan-results-details'));

    expect(exists('store-release-readiness-scan-results-details-checks-count')).toBe(false);
  });

  it('explains the rejection risk when its label is hovered or focused', async () => {
    const { scan } = mockScan({
      status: STATUS.COMPLETED,
      verdict: ENUMS.STORE_RELEASE_VERDICT.MODERATE_REJECTION_RISK,
    });

    await renderAtRoute(pageOf(scan.id));

    await screen.findByText(akMT('storeReleaseReadiness.rejectionRiskChipMedium'));

    const label = element('store-release-readiness-scan-results-details-risk-label');

    expect(label).toHaveAttribute('data-test-store-release-readiness-verdict-note');
    expect(label).toHaveAttribute('tabindex', '0');

    /* Moderate risk takes the amber the design draws it in, not the warning token. */
    expect(label).toHaveClass('text-amber-800');

    /* The info mark sits inside the label, so it takes the label's colour. */
    expect(label).toContainElement(
      element('store-release-readiness-scan-results-details-risk-info-icon')
    );

    await userEvent.hover(label);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      akMT('storeReleaseReadiness.verdictNote')
    );

    expect(label).toHaveAccessibleDescription(akMT('storeReleaseReadiness.verdictNote'));
  });

  it('adds no verdict note to a scan whose risk is still pending', async () => {
    const { scan } = mockScan({
      status: STATUS.IN_PROGRESS,
      verdict: ENUMS.STORE_RELEASE_VERDICT.UNKNOWN,
    });

    await renderAtRoute(pageOf(scan.id));

    await screen.findByText(akMT('storeReleaseReadiness.riskAnalysisPendingChip'));

    expect(exists('store-release-readiness-verdict-note')).toBe(false);
    expect(exists('store-release-readiness-scan-results-details-risk-info-icon')).toBe(false);
  });

  it('orders blockers, warnings, overridden, passed, then untested', async () => {
    const untested = buildStoreReleaseReadinessScanFinding({ id: 1, passed: null });
    const passed = buildStoreReleaseReadinessScanFinding({ id: 2, passed: true });

    const warning = buildStoreReleaseReadinessScanFinding({
      id: 3,
      passed: false,
      severity: SEVERITY.WARNING,
    });

    const blocker = buildStoreReleaseReadinessScanFinding({
      id: 4,
      passed: false,
      severity: SEVERITY.BLOCKER,
    });

    const overridden = buildStoreReleaseReadinessScanFinding({
      id: 5,
      passed: true,
      is_overridden: true,
    });

    await renderAssessment([untested, passed, overridden, warning, blocker]);

    expect(rowIds()).toEqual(['4', '3', '5', '2', '1']);

    expect(element('store-release-readiness-assessment-severity', blocker.id)).toHaveTextContent(
      akMT('storeReleaseReadiness.summaryBlocker')
    );

    expect(element('store-release-readiness-assessment-severity', warning.id)).toHaveTextContent(
      akMT('storeReleaseReadiness.summaryWarning')
    );

    expect(element('store-release-readiness-assessment-policy-cell', passed.id)).toHaveTextContent(
      passed.title
    );
  });

  it('filters by status from the URL', async () => {
    const failed = buildStoreReleaseReadinessScanFinding({ passed: false });
    const passed = buildStoreReleaseReadinessScanFinding({ passed: true });

    await renderAssessment([failed, passed], '?status=passed');

    expect(rowIds()).toEqual([String(passed.id)]);

    expect(element('store-release-readiness-assessment-status-filter')).toHaveTextContent(
      akMT('passed')
    );
  });

  it('narrows to the status chosen and writes it to the URL', async () => {
    const failed = buildStoreReleaseReadinessScanFinding({ passed: false });
    const passed = buildStoreReleaseReadinessScanFinding({ passed: true });

    const { router } = await renderAssessment([failed, passed]);

    await userEvent.click(element('store-release-readiness-assessment-status-filter'));
    await userEvent.click(await screen.findByRole('option', { name: akMT('failed') }));

    await waitFor(() => expect(rowIds()).toEqual([String(failed.id)]));
    expect(router.state.location.search).toEqual({ status: 'failed' });

    await userEvent.click(element('store-release-readiness-assessment-status-filter'));
    await userEvent.click(await screen.findByRole('option', { name: akMT('all') }));

    await waitFor(() => expect(router.state.location.search).toEqual({}));
  });

  it('filters by the chosen categories and says so when nothing matches', async () => {
    /* Distinct prefixes keep one name from containing the other, so the search tells them apart. */
    const first = `alpha-${faker.lorem.word()}`;
    const second = `beta-${faker.lorem.word()}`;
    const firstFailed = buildStoreReleaseReadinessScanFinding({ passed: false, category: first });
    const secondPassed = buildStoreReleaseReadinessScanFinding({ passed: true, category: second });

    const { router } = await renderAssessment([firstFailed, secondPassed]);

    await userEvent.click(element('store-release-readiness-category-filter'));

    const search = await screen.findByPlaceholderText(
      akMT('storeReleaseReadiness.searchCategories')
    );

    await userEvent.type(search, second);
    expect(screen.queryByRole('checkbox', { name: first })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: second }));

    await waitFor(() => expect(rowIds()).toEqual([String(secondPassed.id)]));
    expect(router.state.location.search).toEqual({ categories: [second] });
    expect(element('store-release-readiness-category-filter')).toHaveTextContent(second);

    await userEvent.keyboard('{Escape}');
    await userEvent.click(element('store-release-readiness-assessment-status-filter'));
    await userEvent.click(await screen.findByRole('option', { name: akMT('failed') }));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.assessmentTryAdjustingFilters'))
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-scan-results-assessment-table')).toBe(false);
  });

  it('says so when a category search matches nothing', async () => {
    await renderAssessment([buildStoreReleaseReadinessScanFinding()]);

    await userEvent.click(element('store-release-readiness-category-filter'));

    await userEvent.type(
      await screen.findByPlaceholderText(akMT('storeReleaseReadiness.searchCategories')),
      faker.string.numeric(12)
    );

    expect(screen.getByText(akMT('noResultsFound'))).toBeInTheDocument();
  });

  it('ignores a category in the URL that the scan does not have', async () => {
    const findings = [
      buildStoreReleaseReadinessScanFinding({ category: `alpha-${faker.lorem.word()}` }),
      buildStoreReleaseReadinessScanFinding({ category: `beta-${faker.lorem.word()}` }),
    ];

    await renderAssessment(
      findings,
      `?categories=${encodeURIComponent(JSON.stringify([`gamma-${faker.lorem.word()}`]))}`
    );

    expect(rowIds()).toHaveLength(2);

    expect(element('store-release-readiness-category-filter').textContent).toBe(
      akMT('storeReleaseReadiness.categoryFilter')
    );

    expect(exists('store-release-readiness-scan-results-assessment-filtered-empty')).toBe(false);
  });

  it('names the assessment table for a screen reader', async () => {
    await renderAssessment([buildStoreReleaseReadinessScanFinding({ passed: true })]);

    expect(
      screen.getByRole('table', { name: akMT('storeReleaseReadiness.assessmentResults') })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: akMT('storeReleaseReadiness.assessmentResults') })
    ).toBeInTheDocument();
  });

  it('marks each row with its finding for selectors', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    await renderAssessment([finding]);

    expect(element('store-release-readiness-scan-results-assessment-row', finding.id).tagName).toBe(
      'TR'
    );
  });

  it('clears a category by choosing it again', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    const { router } = await renderAssessment(
      [finding],
      `?categories=${encodeURIComponent(JSON.stringify([finding.category]))}`
    );

    await userEvent.click(element('store-release-readiness-category-filter'));
    await userEvent.click(await screen.findByRole('checkbox', { name: finding.category }));

    await waitFor(() => expect(router.state.location.search).toEqual({}));
  });

  it('ignores an unknown status in the URL', async () => {
    const failed = buildStoreReleaseReadinessScanFinding({ passed: false });
    const passed = buildStoreReleaseReadinessScanFinding({ passed: true });
    const untested = buildStoreReleaseReadinessScanFinding({ passed: null });

    await renderAssessment([failed, passed, untested], '?status=bogus');

    expect(rowIds()).toHaveLength(3);
  });

  it('opens the finding when a row is clicked', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    const { scan, router } = await renderAssessment([finding]);

    await userEvent.click(element('store-release-readiness-assessment-status-cell', finding.id));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${pageOf(scan.id)}/findings/${String(finding.id)}`
      )
    );
  });

  it('links each policy to its finding, so it can open in a new tab', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    const { scan } = await renderAssessment([finding]);

    expect(screen.getByRole('link', { name: new RegExp(finding.title) })).toHaveAttribute(
      'href',
      `${pageOf(scan.id)}/findings/${String(finding.id)}`
    );
  });

  it.each([
    [STATUS.NOT_STARTED, false],
    [STATUS.IN_PROGRESS, false],
    [STATUS.FAILED, false],
    [STATUS.PARTIAL, true],
    [STATUS.COMPLETED, true],
  ])(
    'hides View report until the scan is completed or partial (status %s)',
    async (status, shown) => {
      const { scan } = mockScan({ status });

      await renderAtRoute(pageOf(scan.id));

      await screen.findByText(scan.package_name);

      expect(exists('store-release-readiness-scan-summary-view-report-button')).toBe(shown);
    }
  );

  it('opens the report drawer from View report', async () => {
    const { scan } = mockScan({ status: STATUS.COMPLETED });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(scan.file)), () =>
        HttpResponse.json(
          buildStoreReleaseReadinessReport({
            pdf_status: ENUMS.STORE_RELEASE_REPORT_STATUS.PENDING,
          })
        )
      )
    );

    await renderAtRoute(pageOf(scan.id));

    await screen.findByText(scan.package_name);

    expect(exists('store-release-readiness-report-drawer')).toBe(false);

    await userEvent.click(element('store-release-readiness-scan-summary-view-report-button'));

    expect(await screen.findByText(akMT('downloadReport'))).toBeInTheDocument();

    expect(await screen.findByRole('button', { name: akMT('generateReport') })).toBeInTheDocument();
  });

  it('shows the version and version code once expanded', async () => {
    const { scan, file } = mockScan();

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(String(scan.file), {
        selector: '[data-test-store-release-readiness-scan-summary-release-id]',
      })
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-scan-summary-detail-row')).toBe(false);

    await userEvent.click(element('store-release-readiness-scan-summary-expand-button'));

    const values = () =>
      [
        ...document.querySelectorAll(
          '[data-test-store-release-readiness-scan-summary-detail-value]'
        ),
      ].map((value) => value.textContent);

    await waitFor(() =>
      expect(values()).toEqual([
        file.version,
        file.version_code,
        formatScanDate(scan.completed_at === null ? null : new Date(scan.completed_at)),
      ])
    );

    await userEvent.click(element('store-release-readiness-scan-summary-expand-button'));

    expect(exists('store-release-readiness-scan-summary-detail-row')).toBe(false);
  });

  it('dates a scan never completed by when it was created', async () => {
    const { scan } = mockScan({ completed_at: null });

    await renderAtRoute(pageOf(scan.id));

    await userEvent.click(await screen.findByRole('button', { name: akMT('showMore') }));

    expect(
      screen.getByText(formatScanDate(scan.created_at === null ? null : new Date(scan.created_at)))
    ).toBeInTheDocument();
  });

  it('names the app by its package when the file has no name', async () => {
    const { scan } = mockScan({ file_name: '' });

    await renderAtRoute(pageOf(scan.id));

    expect(
      await screen.findByText(scan.package_name, {
        selector: '[data-test-store-release-readiness-scan-summary-app-name]',
      })
    ).toBeInTheDocument();
  });

  it('opens the finding in a new tab when the row is clicked with Ctrl held', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    const { scan, router } = await renderAssessment([finding]);

    const user = userEvent.setup();

    await user.keyboard('{Control>}');
    await user.click(element('store-release-readiness-assessment-status-cell', finding.id));
    await user.keyboard('{/Control}');

    expect(open).toHaveBeenCalledWith(
      `${pageOf(scan.id)}/findings/${String(finding.id)}`,
      '_blank'
    );

    expect(router.state.location.pathname).toBe(pageOf(scan.id));
  });

  it('opens the finding from the keyboard on a focused row', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    const { scan, router } = await renderAssessment([finding]);

    const row = element('store-release-readiness-assessment-status-cell', finding.id).closest('tr');

    row?.focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${pageOf(scan.id)}/findings/${String(finding.id)}`
      )
    );
  });

  it('follows the policy link from the keyboard', async () => {
    const finding = buildStoreReleaseReadinessScanFinding();

    const { scan, router } = await renderAssessment([finding]);

    screen.getByRole('link', { name: new RegExp(finding.title) }).focus();
    await userEvent.keyboard('{Enter}');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `${pageOf(scan.id)}/findings/${String(finding.id)}`
      )
    );
  });
});
