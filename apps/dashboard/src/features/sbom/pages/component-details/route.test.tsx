import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';

import {
  buildComponentPage,
  mockComponentPage,
  openComponent,
} from '@tests/sbom-component-details';

import { sbomKeys } from '@/features/sbom/queries/keys';
import { buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { element, query, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

describe('the component details route', () => {
  it('redirects the bare address to the overview, keeping the parent and reading once', async () => {
    const parent = buildApiSbomComponent();
    const page = buildComponentPage({ parents: [parent] });
    const spies = mockComponentPage(page);
    const { router } = await renderAtRoute(`${page.base}/${parent.id}`);

    await element('sbom-component-page');

    expect(router.state.location.pathname).toBe(`${page.base}/${parent.id}/overview`);
    expect(router.history).toHaveLength(1);

    expect(
      spies.component.mock.calls.filter(([id]) => id === String(page.component.id))
    ).toHaveLength(1);
  });

  it.each(['overview', 'vulnerabilities'] as const)(
    'titles the %s tab after the tab, the page and the module',
    async (tab) => {
      const page = buildComponentPage();

      await openComponent(page, `${page.base}/0/${tab}`);

      await waitFor(() =>
        expect(document.title).toContain(
          `${akMT(tab)} | ${akMT('sbomModule.componentDetails')} | ${akMT('SBOM')}`
        )
      );
    }
  );

  it('shows the skeleton while the component is read', async () => {
    const page = buildComponentPage();

    mockComponentPage(page);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component(page.component.id)), () => delay('infinite'))
    );

    const { router } = await renderAtRoute(page.scan.path);

    await element('sbom-scan-details-page');
    router.history.push(page.path);

    /* The router holds the pending component back for a second. */
    await waitFor(() => expect(query('sbom-component-skeleton')).toBeInTheDocument(), {
      timeout: 3000,
    });
  });

  it('fails the route when the component is refused', async () => {
    const page = buildComponentPage();

    mockComponentPage(page);

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.component(page.component.id)),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    await renderAtRoute(page.path);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(query('sbom-component-page')).toBeNull();
  });

  it('keeps the component across a change of tab, and reads it afresh on the next opening', async () => {
    const page = buildComponentPage();
    const { spies, user, router, queryClient } = await openComponent(page);

    await user.click(await element('sbom-component-tab', 'vulnerabilities'));
    await element('sbom-vulnerabilities');
    expect(router.state.location.pathname).toBe(`${page.base}/0/vulnerabilities`);

    await user.click(await element('sbom-component-tab', 'overview'));
    await element('sbom-tree');
    expect(spies.component).toHaveBeenCalledTimes(1);

    router.history.push(page.scan.path);
    await element('sbom-scan-details-page');

    await waitFor(() => {
      expect(
        queryClient.getQueryCache().findAll({ queryKey: sbomKeys.component(page.component.id) })
      ).toHaveLength(0);
    });

    expect(
      queryClient.getQueryCache().findAll({ queryKey: sbomKeys.parents(page.component.id) })
    ).toHaveLength(0);

    router.history.push(page.path);
    await element('sbom-component-page');

    expect(spies.component).toHaveBeenCalledTimes(2);
  });
});
