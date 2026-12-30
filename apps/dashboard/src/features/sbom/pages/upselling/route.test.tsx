import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthEndpoints } from '@irene/api/services/auth/endpoints';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { configurationStore } from '@irene/api/stores/configuration';
import { organizationStore } from '@irene/api/stores/organization';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { buildServerConfiguration, buildSession } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildComponentPage, mockComponentPage } from '@tests/sbom-component-details';
import { element, query } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

const SBOM = '/dashboard/sbom';
const APPS = '/dashboard/sbom/apps';
const UNKNOWN = '/dashboard/sbom/unknown';

/** Signs in to an organization with or without the feature, which may hide what it has not bought. */
const useOrganizationWith = ({
  sbom,
  hidesUpsell = false,
}: {
  sbom: boolean;
  hidesUpsell?: boolean;
}) => mockOrganizationFeatures({ sbom }, {}, { hide_upsell_features: hidesUpsell });

/** Refuses every SBOM read, as the server does without the feature, and counts them. */
const refuseSbomReads = (status: number) => {
  const read = vi.fn<(path: string) => void>();

  server.use(
    http.get(buildAPITestURL('api/v2/sb_*'), ({ request }) => {
      read(new URL(request.url).pathname);

      return new HttpResponse(null, { status });
    })
  );

  return read;
};

/** Every address below `/dashboard/sbom`, by the page it names. */
const sbomAddresses = () => {
  const { scan, base } = buildComponentPage();

  return [
    ['the module', SBOM],
    ['the apps', APPS],
    ['the inventory', '/dashboard/sbom/component-inventory?component_query=library'],
    ['past analyses', scan.path.replace(/\/[^/]+$/, '')],
    ['a scan', scan.path],
    ['a component without a tab', `${base}/0`],
    ["a component's overview", `${base}/0/overview`],
    ["a component's vulnerabilities", `${base}/0/vulnerabilities`],
    ['a component under a parent it does not have', `${base}/${scan.file.id}/overview`],
    ["a component's insights", `${base}/0/insights`],
  ] as const;
};

/** Notes, until it is stopped, whether the upselling is ever drawn or named by the tab. */
const watchForUpselling = () => {
  const seen = new Set<string>();

  const look = () => {
    if (query('sbom-upselling-page')) {
      seen.add('page');
    }

    if (document.title.startsWith(`${akMT('SBOM')} | `)) {
      seen.add('title');
    }
  };

  const observer = new MutationObserver(look);
  observer.observe(document, { childList: true, subtree: true, characterData: true });

  return {
    stop: () => {
      observer.disconnect();

      return [...seen];
    },
  };
};

/** Signs out from the account's menu. */
const signOutFromTheMenu = async () => {
  server.use(http.post(`*/${AuthEndpoints.logout()}`, () => HttpResponse.json({})));

  const menu = await element('top-nav-profile');
  await waitFor(() => expect(menu).toBeEnabled());

  await userEvent.click(menu);
  await userEvent.click(await screen.findByRole('menuitem', { name: akMT('logout') }));
};

/** Signs out as another tab does, which removes the session this one reads. */
const signOutInAnotherTab = () =>
  act(async () => {
    clearStoredSession();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
  });

describe('the SBOM routes', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
  });

  afterEach(() => {
    organizationStore.getState().clear();
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it.each(sbomAddresses())(
    'sends an organization that hides what it has not bought to its projects from %s',
    async (_page, address) => {
      useOrganizationWith({ sbom: false, hidesUpsell: true });
      const read = refuseSbomReads(HTTP_STATUS_CODES.FORBIDDEN);

      const { router } = await renderAtRoute(address);

      await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/projects'));
      expect(query('sbom-upselling-page')).toBeNull();
      expect(read).not.toHaveBeenCalled();
    }
  );

  it.each(sbomAddresses())(
    'shows the upselling alone, with no request and no toast, at the address of %s',
    async (_page, address) => {
      const notify = vi.spyOn(akNotify, 'error');

      useOrganizationWith({ sbom: false });
      const read = refuseSbomReads(HTTP_STATUS_CODES.NOT_FOUND);

      const { router } = await renderAtRoute(address);

      expect(await element('sbom-upselling-page')).toBeVisible();
      expect(router.state.location.pathname).toContain(SBOM);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(document.querySelector('[data-test-breadcrumb-link]')).toBeNull();
      expect(read).not.toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();

      await waitFor(() =>
        expect(document.title).toMatch(new RegExp(`^${akMT('SBOM')} \\| [^|]+ \\| [^|]+$`))
      );
    }
  );

  it.each([false, true])(
    'shows the apps list with the feature, whether upsells are hidden or not (%s)',
    async (hidesUpsell) => {
      useOrganizationWith({ sbom: true, hidesUpsell });
      mockSbomModule();

      await renderAtRoute(APPS);

      expect(await element('sbom-apps-page')).toBeVisible();
      expect(query('sbom-upselling-page')).toBeNull();

      await waitFor(() =>
        expect(document.title.startsWith(`${akMT('apps').trim()} | ${akMT('SBOM')} | `)).toBe(true)
      );

      expect(document.title.split(' | ').filter((part) => part === akMT('SBOM'))).toHaveLength(1);
    }
  );

  it('opens the apps list at the bare address with the feature, leaving no entry behind', async () => {
    useOrganizationWith({ sbom: true });
    mockSbomModule();

    const { router } = await renderAtRoute(SBOM);

    expect(await element('sbom-apps-page')).toBeVisible();
    expect(router.state.location.pathname).toBe(APPS);
    expect(router.history).toHaveLength(1);
  });

  it('opens a component page at its own address with the feature', async () => {
    const page = buildComponentPage();

    useOrganizationWith({ sbom: true });
    mockComponentPage(page);

    const { router } = await renderAtRoute(page.path);

    expect(await element('sbom-component-page')).toBeVisible();
    expect(router.state.location.pathname).toBe(page.path);
  });

  it.each([
    ['the menu', signOutFromTheMenu],
    ['another tab', signOutInAnotherTab],
  ])(
    'never shows the upselling to an organization with the feature that signs out from %s',
    async (_place, signOut) => {
      useOrganizationWith({ sbom: true });
      mockSbomModule();

      const { router } = await renderAtRoute(APPS);

      expect(await element('sbom-apps-page')).toBeVisible();
      await waitFor(() => expect(document.title.startsWith(akMT('apps').trim())).toBe(true));

      const upselling = watchForUpselling();

      await signOut();
      await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
      await waitFor(() => expect(query('sbom-apps-page')).toBeNull());

      expect(organizationStore.getState().selected).toBeNull();
      expect(upselling.stop()).toEqual([]);
    }
  );

  it('keeps the organization it has on a filter change, once its answers have left the cache', async () => {
    useOrganizationWith({ sbom: true });
    mockSbomModule();

    const { router, queryClient } = await renderAtRoute(APPS);

    expect(await element('sbom-apps-page')).toBeVisible();

    const asked = vi.fn<() => void>();
    const written = vi.fn<() => void>();

    server.use(
      http.get(`*/${OrganizationEndpoints.list()}`, () => {
        asked();

        return new HttpResponse(null, { status: HTTP_STATUS_CODES.SERVICE_UNAVAILABLE });
      })
    );

    queryClient.removeQueries({ queryKey: ['organization'] });

    const upselling = watchForUpselling();
    const stopCounting = organizationStore.subscribe(written);

    await act(() => router.navigate({ to: APPS, search: { app_query: 'library' }, replace: true }));
    stopCounting();

    expect(router.state.location.search).toMatchObject({ app_query: 'library' });
    expect(query('sbom-apps-page')).toBeVisible();
    expect(asked).not.toHaveBeenCalled();
    expect(written).not.toHaveBeenCalled();
    expect(upselling.stop()).toEqual([]);
  });

  it('shows the not-found page at an unknown address with the feature', async () => {
    useOrganizationWith({ sbom: true });

    await renderAtRoute(UNKNOWN);

    expect(await element('route-not-found')).toBeVisible();
    expect(query('sbom-upselling-page')).toBeNull();
  });

  it('shows the upselling at an unknown address without the feature', async () => {
    useOrganizationWith({ sbom: false });

    const { router } = await renderAtRoute(UNKNOWN);

    expect(await element('sbom-upselling-page')).toBeVisible();
    expect(router.state.location.pathname).toBe(UNKNOWN);
    expect(query('route-not-found')).toBeNull();
  });
});
