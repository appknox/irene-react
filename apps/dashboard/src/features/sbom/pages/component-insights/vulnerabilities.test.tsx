import { screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SBOM_VULNERABILITY_SEVERITY } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import {
  answerAudits,
  auditsPage,
  buildCveAudit,
  buildCveAudits,
  idOf,
  openInsights,
  positionBox,
  shownId,
} from '@tests/sbom-component-insights';

import { buildOwnedFinding } from '@tests/factories';
import { buildComponentPage } from '@tests/sbom-component-details';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { server } from '@tests/server';

setUpScanDetailsSession();

/** Every heading that names the list, of which there is only ever one. */
const headings = () => screen.getAllByText(akMT('vulnerabilities'));

const refused = () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND });

describe('the vulnerabilities of the insights page', () => {
  it('reads one hundred, then the rest in one request', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(130) });
    const { spies } = await openInsights(page);

    expect(await element('sbom-finding-pager-total')).toHaveTextContent('of 130');

    expect(
      spies.vulnerabilityAudits.mock.calls.map(([{ params }]) => Object.fromEntries(params))
    ).toEqual([
      { limit: '100', offset: '0' },
      { limit: '30', offset: '100' },
    ]);
  });

  it('reads no more than five hundred in all', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(520) });
    const { spies } = await openInsights(page);

    expect(await element('sbom-finding-pager-total')).toHaveTextContent('of 500');

    expect(Object.fromEntries(spies.vulnerabilityAudits.mock.calls[1]?.[0].params ?? [])).toEqual({
      limit: '400',
      offset: '100',
    });
  });

  it('shows a skeleton under the heading while they are read, then the first in the list', async () => {
    const audits = buildCveAudits(2);
    const { gate, open } = buildGate();

    const heldBack = answerAudits(async () => {
      await gate;

      return auditsPage(audits);
    });

    await openInsights(buildComponentPage(), { handlers: [heldBack] });

    expect(await element('sbom-insights-vulnerabilities-loading')).toBeVisible();
    expect(headings()).toHaveLength(1);

    open();

    await waitFor(() => expect(shownId()).toBe(idOf(audits[0])));
    expect(query('sbom-insights-vulnerabilities-loading')).toBeNull();
    expect(headings()).toHaveLength(1);
  });

  it('says a refused read failed, and shows the skeleton while it is tried again', async () => {
    const audits = buildCveAudits(1);
    const { gate, open } = buildGate();

    const { user } = await openInsights(buildComponentPage(), {
      handlers: [answerAudits(refused)],
    });

    const error = await element('sbom-insights-vulnerabilities-error');

    expect(error).toHaveAttribute('role', 'alert');
    expect(error).toHaveTextContent(akMT('sbomModule.componentInsights.loadError'));
    expect(headings()).toHaveLength(1);

    server.use(
      answerAudits(async () => {
        await gate;

        return auditsPage(audits);
      })
    );

    await user.click(screen.getByRole('button', { name: akMT('cyod.viewer.retry') }));

    expect(await element('sbom-insights-vulnerabilities-loading')).toBeVisible();
    expect(query('sbom-insights-vulnerabilities-error')).toBeNull();

    open();

    await waitFor(() => expect(shownId()).toBe(idOf(audits[0])));
  });

  it('fails as a whole when the rest are refused', async () => {
    const restRefused = answerAudits(({ request }) =>
      new URL(request.url).searchParams.get('offset') === '0'
        ? auditsPage(buildCveAudits(1), 2)
        : refused()
    );

    await openInsights(buildComponentPage(), { handlers: [restRefused] });

    expect(await element('sbom-insights-vulnerabilities-error')).toBeVisible();
    expect(query('sbom-finding-pager')).toBeNull();
  });

  it.each([
    ['a newer version exists', { version: '"1.0.0"', latest_version: '2.0.0' }, true],
    ['the version is the latest', { version: '2.0.0', latest_version: '2.0.0' }, false],
    ['a version is not semver', { version: '1.0', latest_version: '2.0.0' }, false],
  ])('says there are none, and whether it is outdated when %s', async (_, versions, isOutdated) => {
    await openInsights(buildComponentPage({ component: versions }));

    expect(await element('sbom-insights-vulnerabilities-empty')).toHaveTextContent(
      akMT('sbomModule.componentInsights.noKnownVulnerabilities')
    );

    const outdated = query('sbom-insights-vulnerabilities-outdated');

    if (isOutdated) {
      expect(outdated).toHaveTextContent('This component is outdated: 1.0.0 → 2.0.0.');
    } else {
      expect(outdated).toBeNull();
    }

    expect(headings()).toHaveLength(1);
    expect(query('sbom-finding-pager')).toBeNull();
  });
});

describe('the open vulnerability', () => {
  it('names its severity in words and its verdict, with the summary of the finding', async () => {
    const reachability = buildOwnedFinding();

    const audit = buildCveAudit({ severity: SBOM_VULNERABILITY_SEVERITY.HIGH }, { reachability });

    const { user } = await openInsights(buildComponentPage({ vulnerabilities: [audit] }));

    expect(await element('sbom-insights-vulnerability-severity')).toHaveTextContent(akMT('high'));

    const verdict = akMT('sbomModule.reachability.pathFound');

    await user.hover(await element('sbom-reachability-status', verdict));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(reachability.summary ?? '');

    expect(await element('sbom-vulnerability-description')).toHaveTextContent(
      audit.sb_vulnerability.description
    );
  });

  it('has a dash for a verdict when there is no finding', async () => {
    await openInsights(buildComponentPage({ vulnerabilities: buildCveAudits(1) }));

    expect(await element('sbom-reachability-empty')).toHaveTextContent('-');
  });

  it.each([
    ['GitHub', { vulnerability_id: 'GHSA-qv32-7r6p-xhhh' }, 'openGithubAdvisory'],
    ['another site', { vulnerability_id: 'CVE-2024-0001' }, 'openAdvisory'],
  ] as const)('links to its advisory on %s, and says which it is', async (_, ids, words) => {
    const audit = buildCveAudit(ids);
    const { user } = await openInsights(buildComponentPage({ vulnerabilities: [audit] }));
    const link = await element('sbom-insights-vulnerability-link');
    const opens = akMT(`sbomModule.componentInsights.${words}`);

    expect(link).toHaveAttribute('href', expect.stringContaining(`/${ids.vulnerability_id}`));
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAccessibleName(`${ids.vulnerability_id} - ${opens}`);

    await user.hover(link);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(opens);
  });

  it('is plain text when its source is a script', async () => {
    const audit = buildCveAudit({
      vulnerability_id: 'SNYK-1',
      source_url: 'javascript:alert("/CVE-2024-0001")',
    });

    await openInsights(buildComponentPage({ vulnerabilities: [audit] }));

    await waitFor(() => expect(shownId()).toBe('CVE-2024-0001'));
    expect(query('sbom-insights-vulnerability-link')).toBeNull();
  });

  it('starts closed again, while the pager stays, when another one is opened', async () => {
    const finding = () => buildOwnedFinding({ targets: [] });
    const audits = [1, 2].map(() => buildCveAudit({}, { reachability: finding() }));
    const { user } = await openInsights(buildComponentPage({ vulnerabilities: audits }));

    await user.click(await element('sbom-call-path-full-signatures'));

    expect(query('sbom-call-path-full-signatures')).toHaveAttribute('aria-pressed', 'true');

    const next = await element('sbom-finding-pager-next');

    await user.click(next);
    await waitFor(() => expect(shownId()).toBe(idOf(audits[1])));

    expect(query('sbom-call-path-full-signatures')).toHaveAttribute('aria-pressed', 'false');
    expect(query('sbom-finding-pager-next')).toBe(next);
    expect(next).toHaveFocus();
    expect((await positionBox()).value).toBe('02');
  });
});
