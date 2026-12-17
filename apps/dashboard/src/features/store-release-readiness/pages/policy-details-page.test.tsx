import { faker } from '@faker-js/faker';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  StoreReleaseReadinessEndpoints,
  type ApiStoreReleaseReadinessFinding,
} from '@irene/api/services/store-release-readiness';

import { FileEndpoints } from '@irene/api/services/file';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildFile,
  buildServerConfiguration,
  buildSession,
  buildStoreReleaseReadinessFinding,
  buildStoreReleaseReadinessScan,
} from '@tests/factories';

import { mockOrganizationFeatures, mockOrganizationMe } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const SEVERITY = ENUMS.STORE_RELEASE_FINDING_SEVERITY;

/** The scan every finding in these tests belongs to. */
const scanId = () => faker.number.int({ min: 1, max: 9999 });

/** The finding page's address. */
const pageOf = (scan: number, finding: number) =>
  `/dashboard/store-release-readiness/scan-results/${scan}/findings/${finding}`;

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

/** Whether any element carries a `data-test-*` attribute, with an optional value. */
const exists = (name: string, value?: string) =>
  document.querySelector(
    value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${value}"]`
  ) !== null;

/** The content box of each section of the finding's page: the second child of a section with a heading band above it. */
const policySectionContents = () =>
  [...document.querySelectorAll('section')]
    .filter((section) => section.childElementCount === 2)
    .map((section) => section.lastElementChild);

/** The prefix every policy details attribute shares. */
const POLICY = 'store-release-readiness-policy-details';

/**
 * Answers the finding, counting how often it is read.
 *
 * @param overrides - What the finding must be for the test.
 * @returns The finding answered, and how many times it was asked for.
 */
const mockFinding = (overrides: Partial<ApiStoreReleaseReadinessFinding> = {}) => {
  const finding = buildStoreReleaseReadinessFinding(overrides);
  const reads = { count: 0 };

  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(finding.id)), () => {
      reads.count += 1;

      return HttpResponse.json(finding);
    })
  );

  return { finding, reads };
};

/** Renders the finding's page and waits for its title. */
const renderFinding = async (overrides: Partial<ApiStoreReleaseReadinessFinding> = {}) => {
  const scan = scanId();
  const mocked = mockFinding(overrides);
  const rendered = await renderAtRoute(pageOf(scan, mocked.finding.id));

  await screen.findByText(mocked.finding.title, { selector: `[data-test-${POLICY}-title]` });

  return { scan, ...mocked, ...rendered };
};

/** The drawer open on screen. */
const drawer = () => screen.getByRole('dialog');

describe('store release readiness policy details', () => {
  beforeEach(() => {
    /* A trail another test recorded for this route would otherwise lead to its scan. */
    window.sessionStorage.clear();
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ store_release_readiness: true });
    mockOrganizationMe({ is_owner: true, is_admin: false });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('goes back to the scan results when the finding no longer exists', async () => {
    const scan = buildStoreReleaseReadinessScan();
    const findingId = faker.number.int({ min: 1, max: 9999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(findingId)), () =>
        HttpResponse.json({ detail: faker.lorem.sentence() }, { status: 404 })
      ),
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
        HttpResponse.json(scan)
      ),
      http.get(buildAPITestURL(FileEndpoints.file(scan.file)), () =>
        HttpResponse.json(buildFile({ id: scan.file }))
      )
    );

    const { router } = await renderAtRoute(pageOf(scan.id, findingId));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        `/dashboard/store-release-readiness/scan-results/${scan.id}`
      )
    );

    expect(exists('store-release-readiness-scan-results')).toBe(true);
  });

  it('shows the route error for any other failure', async () => {
    const findingId = faker.number.int({ min: 1, max: 9999 });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(findingId)), () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await renderAtRoute(pageOf(scanId(), findingId));

    expect(await screen.findByRole('alert')).toHaveAttribute('data-test-route-error');
    expect(exists(POLICY)).toBe(false);
  });

  it('names the finding with its category, title and outcome under a trail back to the scan', async () => {
    const { scan, finding } = await renderFinding({ passed: false, severity: SEVERITY.BLOCKER });

    expect(element(`${POLICY}-category`)).toHaveTextContent(finding.category);

    expect(element('store-release-readiness-assessment-status', 'failed')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: akMT('scanResults') })).toHaveAttribute(
      'href',
      `/dashboard/store-release-readiness/scan-results/${scan}`
    );

    expect(screen.getByText(akMT('storeReleaseReadiness.policyDetails'))).toHaveAttribute(
      'aria-current',
      'page'
    );
  });

  it('lets an owner override a failed finding', async () => {
    const { finding, reads } = await renderFinding({ passed: false, is_overridden: false });
    const reason = faker.lorem.sentence();
    const sent = vi.fn<(body: unknown) => void>();

    server.use(
      http.put(
        buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)),
        async ({ request }) => {
          sent(await request.json());

          return HttpResponse.json({});
        }
      )
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));

    expect(
      within(drawer()).getByText(akMT('storeReleaseReadiness.overrideIgnoreConfirmPrompt'))
    ).toBeInTheDocument();

    expect(
      within(drawer()).getByText(akMT('storeReleaseReadiness.overrideConfirmDrawerTitle'))
    ).toBeInTheDocument();

    const input = within(drawer()).getByLabelText(akMT('reason'));

    expect(input).toHaveAttribute(
      'placeholder',
      akMT('storeReleaseReadiness.overrideIgnoreReasonPlaceholder')
    );

    expect(input).toHaveAttribute('rows', '6');

    await userEvent.type(input, `  ${reason}  `);
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.overrideIgnoreSuccess'))
    ).toBeInTheDocument();

    expect(sent).toHaveBeenCalledWith({ comment: reason });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await waitFor(() => expect(reads.count).toBe(2));
  });

  it('still tells the user the outcome when the drawer is dismissed while the override is in flight', async () => {
    const { finding } = await renderFinding({ passed: false });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));

    server.use(
      http.put(
        buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)),
        async () => {
          await gate;

          return HttpResponse.json({});
        }
      )
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));
    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    release();

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.overrideIgnoreSuccess'))
    ).toBeInTheDocument();
  });

  it('keeps Yes, ignore disabled for a reason of only spaces', async () => {
    await renderFinding({ passed: false });

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));

    const save = element(`${POLICY}-override-reason-save-button`);

    expect(save).toBeDisabled();

    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), '    ');

    expect(save).toBeDisabled();
  });

  it('tells the user why an override was refused and keeps the drawer open', async () => {
    const { finding } = await renderFinding({ passed: false });
    const detail = faker.lorem.sentence();

    server.use(
      http.put(buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)), () =>
        HttpResponse.json({ detail }, { status: 400 })
      )
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));

    expect(await screen.findByText(detail)).toBeInTheDocument();
    expect(drawer()).toBeInTheDocument();
  });

  it('shows the reason the server rejected under the reason field', async () => {
    const { finding } = await renderFinding({ passed: false });
    const message = faker.lorem.sentence();

    server.use(
      http.put(buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)), () =>
        HttpResponse.json({ comment: [message] }, { status: 400 })
      )
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));

    expect(await within(drawer()).findByText(message)).toBeInTheDocument();
    expect(within(drawer()).getByLabelText(akMT('reason'))).toHaveAttribute('aria-invalid', 'true');
  });

  it('leaves a rate-limited override to the countdown and keeps the drawer open', async () => {
    const { finding } = await renderFinding({ passed: false });
    const detail = faker.lorem.sentence();
    let refused = false;

    server.use(
      http.put(buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)), () => {
        refused = true;

        return HttpResponse.json({ detail }, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });
      })
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));

    await waitFor(() => expect(refused).toBe(true));
    await waitFor(() => expect(element(`${POLICY}-override-reason-save-button`)).toBeEnabled());

    expect(screen.queryByText(detail)).not.toBeInTheDocument();
    expect(drawer()).toBeInTheDocument();
  });

  it('falls back to a generic message when a refused override says nothing', async () => {
    const { finding } = await renderFinding({ passed: false });

    server.use(
      http.put(buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)), () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(element(`${POLICY}-override-reason-save-button`));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('closes the confirmation on Cancel and starts the next one empty', async () => {
    await renderFinding({ passed: false });

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));
    await userEvent.type(within(drawer()).getByLabelText(akMT('reason')), faker.lorem.word());
    await userEvent.click(within(drawer()).getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(element(`${POLICY}-action-chip`, 'failed-edit'));

    expect(within(drawer()).getByLabelText(akMT('reason'))).toHaveValue('');
  });

  it('shows a member the plain explanation and no actions', async () => {
    mockOrganizationMe({ is_owner: false, is_admin: false });

    const { finding } = await renderFinding({ passed: false, is_overridden: false });

    expect(exists(`${POLICY}-action-chip`)).toBe(false);
    expect(exists(`${POLICY}-explanation-table`)).toBe(false);
    expect(exists(`${POLICY}-remediation-heading`)).toBe(false);

    expect(element(`${POLICY}-evidence-heading`)).toHaveTextContent(
      akMT('storeReleaseReadiness.explanation')
    );

    expect(screen.getByText(finding.explanation)).toBeInTheDocument();
  });

  it('shows an admin the override reason of an overridden finding', async () => {
    mockOrganizationMe({ is_owner: false, is_admin: true });

    const comment = faker.lorem.sentences(2);

    await renderFinding({ passed: true, is_overridden: true, override_comment: comment });

    expect(exists(`${POLICY}-action-chip`, 'failed-edit')).toBe(false);
    expect(exists('store-release-readiness-assessment-status-failed-to-pass-icon')).toBe(true);

    await userEvent.click(element(`${POLICY}-action-chip`, 'override-description'));

    expect(
      within(drawer()).getByText(akMT('storeReleaseReadiness.overrideIgnoreDrawerTitle'))
    ).toBeInTheDocument();

    expect(element(`${POLICY}-override-reason-value`)).toHaveTextContent(comment);
    expect(exists(`${POLICY}-override-reason-save-button`)).toBe(false);
    expect(exists(`${POLICY}-override-reason-cancel-button`)).toBe(false);

    expect(
      within(drawer()).queryByText(akMT('storeReleaseReadiness.overrideIgnoreConfirmPrompt'))
    ).not.toBeInTheDocument();
  });

  it('heads an overridden finding with its violation details and dims its sections', async () => {
    const { finding } = await renderFinding({ passed: true, is_overridden: true });

    expect(element(`${POLICY}-intro-heading`, 'violation')).toHaveTextContent(
      akMT('storeReleaseReadiness.violationDetails')
    );

    expect(element(`${POLICY}-violation`)).toHaveTextContent(finding.evidence);
    expect(document.querySelectorAll('[data-overridden]').length).toBeGreaterThan(0);
  });

  it('tints the content of every section of an overridden finding', async () => {
    await renderFinding({ passed: true, is_overridden: true });

    const contents = policySectionContents();

    expect(contents.length).toBeGreaterThan(0);

    contents.forEach((content) => {
      expect(content).toHaveAttribute('data-overridden');
      expect(content).toHaveClass('data-overridden:bg-neutral-100');
    });
  });

  it('leaves the content of a finding that is not overridden untinted', async () => {
    await renderFinding({ passed: false, is_overridden: false });

    const contents = policySectionContents();

    expect(contents.length).toBeGreaterThan(0);

    contents.forEach((content) => expect(content).not.toHaveAttribute('data-overridden'));
  });

  it('numbers the remediation steps from the finding as an ordered list', async () => {
    const { finding } = await renderFinding({
      passed: false,
      remediation_steps: [faker.lorem.sentence(), faker.lorem.sentence()],
    });

    const list = element(`${POLICY}-remediation-steps`);

    expect(list.tagName).toBe('OL');

    expect(
      within(list)
        .getAllByRole('listitem')
        .map((step) => step.textContent)
    ).toEqual(finding.remediation_steps);
  });

  it('keeps the section headings clear of the header by its measured height', async () => {
    const height = faker.number.int({ min: 120, max: 320 });
    const observers: { callback: ResizeObserverCallback; observer: ResizeObserver }[] = [];

    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height);

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          observers.push({ callback, observer: this });
        }

        observe() {} // NOSONAR
        unobserve() {} // NOSONAR
        disconnect() {} // NOSONAR
      }
    );

    await renderFinding({ passed: false });

    const page = element(POLICY);

    expect(page.style.getPropertyValue('--policy-details-header-height')).toBe(`${height}px`);

    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(height + 40);
    act(() => observers.forEach(({ callback, observer }) => callback([], observer)));

    expect(page.style.getPropertyValue('--policy-details-header-height')).toBe(`${height + 40}px`);
  });

  it.each([
    ['an empty list of', []],
    ['no', undefined],
  ])('shows a dash where the finding sends %s remediation steps', async (_label, steps) => {
    await renderFinding({ passed: false, remediation_steps: steps });

    expect(element(`${POLICY}-remediation-empty`)).toHaveTextContent('—');
  });

  it('lays out the evidence behind a failed finding for an owner', async () => {
    const { finding } = await renderFinding({ passed: false });
    const table = element(`${POLICY}-explanation-table`);

    expect(table).toHaveAttribute('aria-label', akMT('storeReleaseReadiness.explanation'));

    expect(
      within(table)
        .getAllByRole('row')
        .map((row) => [
          within(row).getByRole('rowheader').textContent,
          within(row).getByRole('cell').textContent,
        ])
    ).toEqual([
      [akMT('storeReleaseReadiness.explanationSource'), finding.source],
      [akMT('storeReleaseReadiness.explanationFieldChecked'), finding.field_checked],
      [akMT('storeReleaseReadiness.explanationExpected'), finding.expected],
      [akMT('storeReleaseReadiness.explanationActualFound'), finding.evidence],
      [akMT('storeReleaseReadiness.explanation'), finding.explanation],
    ]);
  });

  it('heads a passing finding with Evidence', async () => {
    const { finding } = await renderFinding({ passed: true, is_overridden: false });

    expect(element(`${POLICY}-intro-heading`, 'evidence')).toHaveTextContent(
      akMT('storeReleaseReadiness.evidence')
    );

    expect(exists(`${POLICY}-intro-heading`, 'violation')).toBe(false);
    expect(exists(`${POLICY}-action-chip`)).toBe(false);
    expect(element(`${POLICY}-violation`)).toHaveTextContent(finding.evidence);
    expect(document.querySelector('[data-overridden]')).toBeNull();
  });

  it('shows a dash where the finding has no evidence', async () => {
    await renderFinding({ passed: null, evidence: '' });

    expect(element('store-release-readiness-assessment-status', 'untested')).toBeInTheDocument();
    expect(element(`${POLICY}-violation`)).toHaveTextContent('—');
  });

  it('opens the policy reference in a new tab', async () => {
    const { finding } = await renderFinding();
    const link = element(`${POLICY}-policy-reference`);

    expect(element(`${POLICY}-intro-heading`, 'policyReference')).toHaveTextContent(
      akMT('storeReleaseReadiness.policyReference')
    );

    expect(link).toHaveAttribute('href', finding.guideline_reference);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveTextContent(finding.guideline_reference);
  });
});
