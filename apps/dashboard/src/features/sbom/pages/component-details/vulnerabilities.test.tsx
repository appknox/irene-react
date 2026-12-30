import { waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import {
  SbomEndpoints,
  SBOM_VULNERABILITY_SEVERITY as SEVERITY,
  type ApiSbomVulnerabilityAudit,
} from '@irene/api/services/sbom';

import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { buildApiSbomVulnerabilityAudit } from '@tests/factories';
import { buildComponentPage, openComponent } from '@tests/sbom-component-details';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

type Vulnerability = Partial<ApiSbomVulnerabilityAudit['sb_vulnerability']>;

const audit = (
  vulnerability: Vulnerability = {},
  overrides: Partial<ApiSbomVulnerabilityAudit> = {}
) => {
  const built = buildApiSbomVulnerabilityAudit(overrides);

  return { ...built, sb_vulnerability: { ...built.sb_vulnerability, ...vulnerability } };
};

const rows = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[data-test-sbom-vulnerability-row]'));

const part = (row: HTMLElement, name: string) =>
  row.querySelector<HTMLElement>(`[data-test-sbom-vulnerability-${name}]`);

async function openVulnerabilities(
  vulnerabilities: ApiSbomVulnerabilityAudit[],
  component: Parameters<typeof buildComponentPage>[0] = {}
) {
  const page = buildComponentPage({ ...component, vulnerabilities });
  const opened = await openComponent(page, `${page.base}/0/vulnerabilities`);

  await element('sbom-vulnerabilities');
  await waitFor(() => expect(query('sbom-list-state')?.getAttribute('aria-busy')).not.toBe('true'));

  return { ...opened, page };
}

/** Opens the first row and answers its detail. */
async function expandFirst(user: Awaited<ReturnType<typeof openVulnerabilities>>['user']) {
  const toggle = await element('sbom-vulnerability-toggle');

  await user.click(toggle);

  return element('sbom-vulnerability-detail');
}

describe('the vulnerabilities of a component', () => {
  it('lists vulnerabilities with id, severity chip and CVSS score, "-" for unknown severity', async () => {
    const found = [
      audit({ severity: SEVERITY.CRITICAL, score: '9.8' }),
      audit({ severity: SEVERITY.UNKNOWN, score: '5' }),
      audit({ severity: SEVERITY.LOW, score: '-1' }),
      audit({ severity: SEVERITY.INFO, score: 'n/a' }),
    ];

    await openVulnerabilities(found);
    await waitFor(() => expect(rows()).toHaveLength(4));

    expect(rows().map((row) => part(row, 'id')?.textContent)).toEqual(
      found.map(({ sb_vulnerability }) => sb_vulnerability.vulnerability_id)
    );

    expect(rows().map((row) => part(row, 'severity')?.textContent)).toEqual(
      (['critical', 'unknown', 'low', 'info'] as const).map((key) => akMT(key))
    );

    expect(rows().map((row) => part(row, 'score')?.textContent)).toEqual(['9.8', '-', '-', '-']);
  });

  it.each([
    ['critical', SEVERITY.CRITICAL, 'bg-severity-critical'],
    ['high', SEVERITY.HIGH, 'bg-severity-high'],
    ['medium', SEVERITY.MEDIUM, 'bg-severity-medium'],
    ['low', SEVERITY.LOW, 'bg-severity-low'],
    ['info', SEVERITY.INFO, 'bg-blue-900'],
    ['none', SEVERITY.NONE, 'bg-severity-untested'],
    ['unknown', SEVERITY.UNKNOWN, 'bg-neutral-900'],
  ])('colours the %s severity chip', async (key, severity, colour) => {
    await openVulnerabilities([audit({ severity })]);

    expect(await element('sbom-vulnerability-severity', key)).toHaveClass(colour);
  });

  it('draws the reachability column only for a component with a reachability record', async () => {
    const found = [audit({}, { reachability: { verdict: 'REACHABLE' } }), audit()];

    const reachability = {
      verdict: 'REACHABLE',
      path_found_count: 1,
      advisory_count: 2,
      unknown_count: 0,
    };

    const heads = () =>
      Array.from(
        document.querySelectorAll('[data-test-sbom-vulnerability-head]'),
        (node) => node.textContent
      );

    const first = await openVulnerabilities(found, { component: { reachability } });

    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(heads()).toHaveLength(4);
    expect(heads()[1]).toBe(akMT('sbomModule.reachability.title'));

    expect(part(rows()[0], 'reachability')).toHaveTextContent(
      akMT('sbomModule.reachability.pathFound')
    );

    expect(part(rows()[1], 'reachability')).toHaveTextContent('-');
    first.unmount();

    await openVulnerabilities(found);
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(heads()).toHaveLength(3);
    expect(part(rows()[0], 'reachability')).toBeNull();
  });

  it('expands a vulnerability to its description, affected and fixed versions and source', async () => {
    const range = JSON.stringify({ version: '1.0.0', less_than: '1.4.0' });
    const found = [audit({}, { versions: [{ version: null, version_range: range }] }), audit()];
    const vulnerability = found[0].sb_vulnerability;
    const { user } = await openVulnerabilities(found);
    const toggle = await element('sbom-vulnerability-toggle');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAccessibleName(vulnerability.vulnerability_id);

    const detail = await expandFirst(user);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(detail).toHaveTextContent(vulnerability.description);
    expect(detail).toHaveTextContent(`>= 1.0.0, < 1.4.0`);
    expect(detail).toHaveTextContent('1.4.0');
    expect(detail).toHaveTextContent(vulnerability.source_name);

    const link = part(detail, 'source-link');

    expect(link).toHaveAttribute('href', vulnerability.source_url);
    expect(link).toHaveAttribute('target', '_blank');
    expect(part(detail, 'insight-link')).toBeNull();

    await user.click(within(rows()[1]).getByRole('button', { expanded: false }));

    expect(document.querySelectorAll('[data-test-sbom-vulnerability-detail]')).toHaveLength(2);

    await user.click(toggle);

    expect(document.querySelectorAll('[data-test-sbom-vulnerability-detail]')).toHaveLength(1);
  });

  it('shows notAvailable for a missing affected or fixed version, and the empty illustration when there are none', async () => {
    const versions = (...ranges: object[]) =>
      ranges.map((range) => ({ version: null, version_range: JSON.stringify(range) }));

    const found = [
      audit({}, { versions: versions({ version: '2.0.0' }, { version: '0' }) }),
      audit({ source_url: 'javascript:alert(1)' }, { versions: versions({ version: '' }) }),
    ];

    const { user } = await openVulnerabilities(found);
    const detail = await expandFirst(user);
    const table = part(detail, 'versions');

    expect(table?.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(table).toHaveTextContent(`2.0.0${akMT('notAvailable')}`);

    await user.click(within(rows()[1]).getByRole('button', { expanded: false }));

    const second = part(rows()[1], 'detail');

    expect(second && part(second, 'versions')).toBeNull();

    expect(second && part(second, 'versions-empty')).toHaveTextContent(
      akMT('sbomModule.affectedAndFixedVersion.emptyTitle')
    );

    expect(second && part(second, 'source-link')).toBeNull();
    expect(second).toHaveTextContent('javascript:alert(1)');
  });

  it.each([
    ['its exposure', { verdict: 'UNKNOWN', exposure: 'CONFIRMED_EXPOSURE' }],
    ['its verdict', { verdict: 'NO_PATH_FOUND' }],
  ])('links to the insight of a finding by %s', async (_, reachability) => {
    const found = audit({ vulnerability_id: 'GHSA a&b' }, { reachability });
    const { user, page } = await openVulnerabilities([found]);
    const detail = await expandFirst(user);

    expect(part(detail, 'insight-link')).toHaveAttribute(
      'href',
      `${page.base}/0/insights?vuln=GHSA%20a%26b`
    );
  });

  it('says there are no known vulnerabilities for a component with none', async () => {
    await openVulnerabilities([]);

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('sbomModule.knownVulnerabilitiesEmptyText.title')
    );

    expect(query('sbom-vulnerability-head')).toBeNull();
  });

  it('says a refused request could not be loaded, and never that there are none', async () => {
    const said = vi.spyOn(akNotify, 'error');
    const page = buildComponentPage();
    const opened = await openComponent(page);

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.vulnerabilityAudits('*')),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    await opened.user.click(await element('sbom-component-tab', 'vulnerabilities'));

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(query('sbom-list-state-empty-description')).toBeNull();
    await waitFor(() => expect(said).toHaveBeenCalledExactlyOnceWith(akMT('pleaseTryAgain')));
  });

  it('pages vulnerabilities by 10 without touching the address', async () => {
    const found = Array.from({ length: 12 }, () => audit());
    const { user, router, spies, page } = await openVulnerabilities(found);

    await waitFor(() => expect(rows()).toHaveLength(10));
    await expandFirst(user);

    await user.click(within(await element('sbom-vulnerabilities')).getByText(akMT('next')));
    await waitFor(() => expect(rows()).toHaveLength(2));

    expect(query('sbom-vulnerability-detail')).toBeNull();
    expect(router.state.location.href).toBe(`${page.base}/0/vulnerabilities`);
    expect(spies.vulnerabilityAudits.mock.calls.at(-1)?.[0].params.get('offset')).toBe('10');

    await user.click(within(await element('sbom-vulnerabilities')).getByText(akMT('previous')));
    await waitFor(() => expect(rows()).toHaveLength(10));
    expect(query('sbom-vulnerability-detail')).toBeNull();
  });

  it('keeps the paging when the next page is refused, and leaves no rows under its range', async () => {
    const found = Array.from({ length: 11 }, () => audit());
    const { user } = await openVulnerabilities(found);

    await waitFor(() => expect(rows()).toHaveLength(10));

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.vulnerabilityAudits('*')), ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '10'
          ? new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
          : undefined
      )
    );

    const said = vi.spyOn(akNotify, 'error');
    const list = within(await element('sbom-vulnerabilities'));

    await user.click(list.getByText(akMT('next')));
    await waitFor(() => expect(said).toHaveBeenCalled());

    expect(await element('sbom-list-state-empty-title')).toHaveTextContent(
      akMT('errorCouldNotLoadData')
    );

    expect(rows()).toHaveLength(0);

    await user.click(list.getByText(akMT('previous')));
    await waitFor(() => expect(rows()).toHaveLength(10));
  });

  it('lists an audit the server sends without a vulnerability beside the others', async () => {
    const [unnamed, named] = [audit(), audit({ severity: SEVERITY.HIGH, score: '7.1' })];
    const page = buildComponentPage();
    const opened = await openComponent(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.vulnerabilityAudits('*')), () =>
        HttpResponse.json({
          count: 2,
          next: null,
          previous: null,
          results: [{ ...unnamed, sb_vulnerability: null }, named],
        })
      )
    );

    await opened.user.click(await element('sbom-component-tab', 'vulnerabilities'));
    await waitFor(() => expect(rows()).toHaveLength(2));

    const [first, second] = rows();

    expect(part(first, 'id')).toBeEmptyDOMElement();
    expect(part(first, 'severity')).toHaveTextContent(akMT('unknown'));
    expect(part(first, 'score')).toHaveTextContent('-');
    expect(within(first).getByRole('button', { name: akMT('unknown') })).toBeVisible();
    expect(part(second, 'id')).toHaveTextContent(named.sb_vulnerability.vulnerability_id);
  });
});
