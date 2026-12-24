import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import {
  buildCveAudit,
  buildCveAudits,
  idOf,
  insightsPath,
  openInsights,
  positionBox,
  shownId,
  trailSteps,
} from '@tests/sbom-component-insights';

import { sbomPath } from '@/features/sbom/utils/paths';
import { renderAtRoute } from '@tests/render';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

/** A component's page with three vulnerabilities. */
const pageOfThree = () => buildComponentPage({ vulnerabilities: buildCveAudits(3) });

describe('the vulnerability in the address', () => {
  it('opens the one it names, whatever the case', async () => {
    const page = pageOfThree();
    const wanted = idOf(page.vulnerabilities[1]);
    const { router } = await openInsights(page, { search: `?vuln=${wanted.toLowerCase()}` });

    await waitFor(() => expect(shownId()).toBe(wanted));
    expect((await positionBox()).value).toBe('02');
    expect(router.history.location.search).toBe(`?vuln=${wanted.toLowerCase()}`);
  });

  it.each([
    ['names none', ''],
    ['is one no vulnerability has', '?vuln=NOPE-0000'],
  ])('opens the first and leaves the address alone when it %s', async (_, search) => {
    const page = pageOfThree();
    const { router } = await openInsights(page, { search });

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));
    expect(router.history.location.search).toBe(search);
  });

  it('reads an id of digits as text', async () => {
    const audits = [buildCveAudit(), buildCveAudit({ vulnerability_id: '1234' })];

    await openInsights(buildComponentPage({ vulnerabilities: audits }), { search: '?vuln=1234' });

    await waitFor(() => expect(shownId()).toBe('1234'));
  });

  it('opens the first one named by an address that names two', async () => {
    const page = pageOfThree();
    const [, second, third] = page.vulnerabilities.map(idOf);

    await openInsights(page, { search: `?vuln=${second}&vuln=${third}` });

    await waitFor(() => expect(shownId()).toBe(second));
  });

  it('opens the first vulnerability for an empty one', async () => {
    const page = pageOfThree();

    await openInsights(page, { search: '?vuln=' });

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));
  });

  it('is replaced as the pager moves, without a history entry or a request', async () => {
    const page = pageOfThree();
    const { spies, user, router } = await openInsights(page);
    const { project, file } = page.scan;

    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[1])));

    const requests = () => Object.values(spies).map((spy) => spy.mock.calls.length);
    const before = requests();
    await user.click(await element('sbom-finding-pager-next'));
    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[2])));

    expect(router.history.location.href).toBe(
      sbomPath({
        page: 'componentInsights',
        projectId: String(project.id),
        fileId: String(file.id),
        componentId: String(page.component.id),
        parentId: '0',
        vulnerabilityId: idOf(page.vulnerabilities[2]),
      })
    );

    expect(router.history.location.search).toBe(`?vuln=${idOf(page.vulnerabilities[2])}`);
    expect(router.history).toHaveLength(1);
    expect(requests()).toEqual(before);
  });

  describe('when an earlier vulnerability names the CVE of a later one as its source', () => {
    const openAlias = (search?: string) => {
      const [own, last] = [buildCveAudit(), buildCveAudit()];

      const alias = buildCveAudit({
        vulnerability_id: 'GHSA-qv32-7r6p-xhhh',
        source_url: `https://nvd.nist.gov/vuln/detail/${idOf(own)}`,
      });

      const page = buildComponentPage({ vulnerabilities: [alias, own, last] });

      return { page, own, opening: openInsights(page, { search: search && `?vuln=${idOf(own)}` }) };
    };

    const position = async () => (await positionBox()).valueAsNumber;

    it('steps past both with the arrows, and back', async () => {
      const { user } = await openAlias().opening;

      await user.click(await element('sbom-finding-pager-next'));
      await waitFor(async () => expect(await position()).toBe(2));
      await user.click(await element('sbom-finding-pager-next'));
      await waitFor(async () => expect(await position()).toBe(3));
      await user.click(await element('sbom-finding-pager-previous'));
      await waitFor(async () => expect(await position()).toBe(2));
    });

    it('opens the later one from the number box', async () => {
      const { own, opening } = openAlias();
      const { user, router } = await opening;
      const box = await positionBox();

      await user.clear(box);
      await user.type(box, '2{Enter}');
      await waitFor(async () => expect(await position()).toBe(2));

      expect(router.history.location.search).toBe(`?vuln=${idOf(own)}`);
    });

    it('opens the later one from a link to its CVE', async () => {
      await openAlias('own').opening;
      await waitFor(async () => expect(await position()).toBe(2));
    });
  });

  it('stays on the first of two vulnerabilities that share an id', async () => {
    const [first, last] = buildCveAudits(2);
    const twin = buildCveAudit({ vulnerability_id: idOf(first) });

    const page = buildComponentPage({
      vulnerabilities: [first, twin, last].flatMap((a) => a ?? []),
    });

    const { user } = await openInsights(page);

    await user.click(await element('sbom-finding-pager-next'));
    expect((await positionBox()).value).toBe('01');

    const box = await positionBox();

    await user.clear(box);
    await user.type(box, '3{Enter}');
    await waitFor(() => expect(shownId()).toBe(idOf(last)));
  });

  it('is the one typed into the box of the pager', async () => {
    const page = pageOfThree();
    const { user } = await openInsights(page);
    const box = await positionBox();

    await user.clear(box);
    await user.type(box, '3{Enter}');

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[2])));
    expect(box).toHaveFocus();
  });
});

describe('the insights route', () => {
  it('is a page of its own, titled after itself and the module', async () => {
    await openInsights(pageOfThree());

    await waitFor(() =>
      expect(document.title).toContain(
        `${akMT('sbomModule.componentInsights.title')} | ${akMT('SBOM')}`
      )
    );

    expect(query('sbom-component-tab')).toBeNull();
  });

  it('shows the skeleton of a component while it is read', async () => {
    const page = pageOfThree();

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component(page.component.id)), () => delay('infinite'))
    );

    const { router } = await renderAtRoute(page.scan.path);

    await element('sbom-scan-details-page');
    act(() => router.history.push(insightsPath(page)));

    /* The router holds the pending component back for a second. */
    await waitFor(() => expect(query('sbom-component-skeleton')).toBeInTheDocument(), {
      timeout: 3000,
    });
  });

  it('shows the error page for a refused component, and reads it again on the next opening', async () => {
    const page = pageOfThree();
    const url = buildAPITestURL(SbomEndpoints.component(page.component.id));

    mockComponentPage(page);

    server.use(
      http.get(url, () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    const { router } = await renderAtRoute(insightsPath(page));

    await element('route-error');
    expect(query('sbom-insights-page')).toBeNull();

    const spies = mockComponentPage(page);

    act(() => router.history.push(page.scan.path));
    await element('sbom-scan-details-page');
    act(() => router.history.push(insightsPath(page)));
    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));

    expect(spies.component).toHaveBeenCalledTimes(1);
  });

  it('reads the component and the vulnerabilities once when React mounts it twice', async () => {
    const page = pageOfThree();
    const { spies } = await openInsights(page, { strict: true });

    await waitFor(() => expect(shownId()).toBe(idOf(page.vulnerabilities[0])));

    expect(spies.component).toHaveBeenCalledTimes(1);
    expect(spies.vulnerabilityAudits).toHaveBeenCalledTimes(1);
  });

  it('trails SCA > the scan on its Complete view > Reachability Insights', async () => {
    const page = pageOfThree();
    const { lastFile, path } = page.scan;

    await openInsights(page, { search: `?vuln=${idOf(page.vulnerabilities[1])}` });

    const trail = within(await screen.findByRole('navigation', { name: 'Breadcrumb' }));
    const scan = `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${lastFile.name})`;

    expect(trailSteps()).toEqual([
      akMT('sbomModule.scaBreadcrumbTitle'),
      scan,
      akMT('sbomModule.componentInsights.title'),
    ]);

    expect(trail.getByRole('link', { name: scan })).toHaveAttribute('href', `${path}?tab=complete`);
  });
});
