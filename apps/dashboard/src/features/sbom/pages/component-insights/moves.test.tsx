import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { akMT } from '@irene/translations/intl';
import { readTrail } from '@irene/ui/ak-route-breadcrumbs/helpers';

import {
  buildComponentPage,
  mockComponentPage,
  openComponent,
} from '@tests/sbom-component-details';

import {
  answerAudits,
  auditsPage,
  buildCveAudit,
  buildCveAudits,
  idOf,
  insightsPath,
  openInsights,
  shownId,
  trailSteps,
} from '@tests/sbom-component-insights';

import { sbomKeys } from '@/features/sbom/queries/keys';
import { buildApiSbomComponent, buildOwnedFinding } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { server } from '@tests/server';

setUpScanDetailsSession();

const trail = () => within(screen.getByRole('navigation', { name: 'Breadcrumb' }));

const SCA = akMT('sbomModule.scaBreadcrumbTitle');
const DETAILS = akMT('sbomModule.componentDetails');
const INSIGHTS = akMT('sbomModule.componentInsights.title');

/** The scan's step of a page's trail. */
const scanStep = ({ scan }: ReturnType<typeof buildComponentPage>) =>
  `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${scan.lastFile.name})`;

/** The steps of the trail as recorded for the page opened next. */
const recordedSteps = () => readTrail()?.items ?? [];

/** Whether the skeleton is drawn at any time from now until the test ends. */
function watchForSkeleton() {
  const seen = vi.fn();
  const observer = new MutationObserver(() => query('sbom-component-skeleton') && seen());

  observer.observe(document.body, { childList: true, subtree: true });
  onTestFinished(() => observer.disconnect());

  return seen;
}

describe('moving between component details and insights', () => {
  it('opens a vulnerability from its row, reading the component once with no skeleton', async () => {
    const audits = [buildCveAudit(), buildCveAudit({}, { reachability: buildOwnedFinding() })];
    const page = buildComponentPage({ vulnerabilities: audits });

    const { spies, user } = await openComponent(page, `${page.base}/0/vulnerabilities`);
    const row = await element('sbom-vulnerability-row', String(audits[1]?.id));

    await user.click(within(row).getByRole('button', { name: idOf(audits[1]) }));
    spies.component.mockClear();

    const skeleton = watchForSkeleton();
    await user.click(await element('sbom-vulnerability-insight-link'));
    await waitFor(() => expect(shownId()).toBe(idOf(audits[1])));

    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(skeleton).not.toHaveBeenCalled();
    expect(trailSteps()).toEqual([SCA, scanStep(page), DETAILS, INSIGHTS]);
  });

  it('returns to the details by the trail, reading the component once with no skeleton', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(1) });
    const { spies, user, router } = await openComponent(page);

    act(() => router.history.push(insightsPath(page)));
    await element('sbom-insights-page');
    spies.component.mockClear();

    const skeleton = watchForSkeleton();

    await user.click(trail().getByRole('link', { name: DETAILS }));
    await element('sbom-component-page');

    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(skeleton).not.toHaveBeenCalled();
    expect(trailSteps()).toEqual([SCA, scanStep(page), DETAILS]);
  });

  it('links its own step to the page without a vulnerability', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(2) });

    await openInsights(page, { search: `?vuln=${idOf(page.vulnerabilities[1])}` });

    expect(recordedSteps().at(-1)).toMatchObject({
      route: 'authenticated.dashboard.sbom.component-insights',
      to: insightsPath(page),
      models: [page.scan.project.id, page.scan.file.id, page.component.id, 0].map(String),
    });
  });
});

describe('opening another record', () => {
  it.each([
    ['insights', INSIGHTS, 'sbom-insights-page'],
    ['overview', DETAILS, 'sbom-component-page'],
  ])('starts the trail of the %s of another component again', async (tab, title, drawn) => {
    const other = buildApiSbomComponent();
    const page = buildComponentPage({ parents: [other] });

    mockComponentPage(page);

    const { router } = await renderAtRoute(`${page.base}/0/${tab}`);

    await element(drawn);
    act(() => router.history.push(`${page.scan.path}/components/${other.id}/0/${tab}`));

    /* The step on record is what the next page's trail links back to. */
    await waitFor(() => expect(recordedSteps().at(-1)?.models).toContain(String(other.id)));
    expect(trailSteps()).toEqual([SCA, scanStep(page), title]);
  });

  it('reads the component and its vulnerabilities on each opening, and holds neither after', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(1) });
    const { spies, router, queryClient } = await openInsights(page);

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));

    act(() => router.history.push(page.scan.path));
    await element('sbom-scan-details-page');

    const held = () =>
      [
        sbomKeys.component(page.component.id),
        sbomKeys.allVulnerabilities(page.component.id),
      ].flatMap((queryKey) => queryClient.getQueryCache().findAll({ queryKey }));

    await waitFor(() => expect(held()).toHaveLength(0));

    act(() => router.history.push(insightsPath(page)));
    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));

    expect(spies.component).toHaveBeenCalledTimes(2);
    expect(spies.vulnerabilityAudits).toHaveBeenCalledTimes(2);
  });

  it('reads the vulnerabilities again under another parent, showing the skeleton meanwhile', async () => {
    const parent = buildApiSbomComponent();
    const [before, after] = [buildCveAudits(1), buildCveAudits(1)];
    const page = buildComponentPage({ parents: [parent], vulnerabilities: before });
    const { router } = await openInsights(page);
    const { gate, open } = buildGate();

    await waitFor(() => expect(shownId()).toBe(idOf(before[0])));

    server.use(
      answerAudits(async () => {
        await gate;

        return auditsPage(after);
      })
    );

    act(() => router.history.push(`${page.base}/${parent.id}/insights`));

    expect(await element('sbom-insights-vulnerabilities-loading')).toBeVisible();
    expect(shownId()).toBeUndefined();

    open();
    await waitFor(() => expect(shownId()).toBe(idOf(after[0])));
  });

  it('shows the skeleton rather than a list still held from an earlier opening', async () => {
    const audits = buildCveAudits(1);
    const page = buildComponentPage({ vulnerabilities: audits });
    const { gate, open } = buildGate();

    mockComponentPage(page);

    server.use(
      answerAudits(async () => {
        await gate;

        return auditsPage(audits);
      })
    );

    const { router, queryClient } = await renderAtRoute(page.scan.path);

    await element('sbom-scan-details-page');
    queryClient.setQueryData(sbomKeys.allVulnerabilities(page.component.id), []);
    act(() => router.history.push(insightsPath(page)));

    expect(await element('sbom-insights-vulnerabilities-loading')).toBeVisible();
    expect(query('sbom-insights-vulnerabilities-empty')).toBeNull();

    open();
    await waitFor(() => expect(shownId()).toBe(idOf(audits[0])));
  });

  it('does not read the vulnerabilities again when the window is focused or the network returns', async () => {
    const page = buildComponentPage({ vulnerabilities: buildCveAudits(1) });
    const { spies } = await openInsights(page);

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));

    act(() => {
      window.dispatchEvent(new Event('offline'));
      window.dispatchEvent(new Event('online'));
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(query('sbom-insights-vulnerabilities-loading')).toBeNull();
    expect(spies.vulnerabilityAudits).toHaveBeenCalledTimes(1);
  });
});
