import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SbomEndpoints } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  appRows,
  inventoryPath,
  openInventory,
  openInventoryDrawer,
  pressFirstComponent,
  searchBox,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { rateLimitToasts } from '@tests/rate-limit';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const REASON = 'Refused';

const watchErrors = () => vi.spyOn(akNotify, 'error').mockReturnValue('');

/** Refuses a request, or only the page at one offset; every other page is still answered. */
const refuse = (
  path: string,
  {
    offset,
    body = { detail: REASON },
    status = HTTP_STATUS_CODES.FORBIDDEN,
  }: { offset?: string; body?: { detail: string } | null; status?: number } = {}
) =>
  server.use(
    http.get(buildAPITestURL(path), ({ request }) => {
      const asked = new URL(request.url).searchParams.get('offset');

      return offset === undefined || asked === offset
        ? HttpResponse.json(body, { status })
        : undefined;
    })
  );

const pagination = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-slot="pagination"]');

const components = (count: number) =>
  Array.from({ length: count }, () => buildApiSbomInventoryComponent());

const apps = (count: number) => Array.from({ length: count }, () => buildApiSbomProject());

const closeDrawer = async (user: Awaited<ReturnType<typeof openInventory>>['user']) => {
  await user.click(
    within(await element('sbom-inventory-drawer')).getByRole('button', { name: akMT('close') })
  );

  await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
};

describe('a refused search of the SBOM component inventory', () => {
  it.each([
    ["the server's reason", { detail: REASON }, (): string => REASON],
    ['the retry message when it gives none', null, (): string => akMT('pleaseTryAgain')],
  ])('shows %s, and takes the rows of the search before away', async (_, body, message) => {
    const notify = watchErrors();

    const { user, container } = await openInventory(inventoryPath('junit'), {
      inventory: components(2),
    });

    await waitFor(() => expect(rows()).toHaveLength(2));

    refuse(SbomEndpoints.inventory(), { body });
    await user.type(await searchBox(), '5');

    await waitFor(() => expect(notify).toHaveBeenCalledWith(message()));
    expect(notify).toHaveBeenCalledTimes(1);

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.componentInventory.noResultsTitle'))).toBeNull();
    expect(rows()).toHaveLength(0);
    expect(pagination(container)).toBeNull();
  });

  it('leaves a rate limit to the countdown', async () => {
    const notify = watchErrors();
    const { user } = await openInventory(inventoryPath('junit'), { inventory: components(2) });

    await waitFor(() => expect(rows()).toHaveLength(2));

    refuse(SbomEndpoints.inventory(), { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });
    await user.type(await searchBox(), '5');

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    await waitFor(() => expect(rateLimitToasts(notify).hasCountdown).toBe(true));
    expect(rateLimitToasts(notify).others).toEqual([]);
  });

  it('keeps the pages when only a later one is refused, so the reader can go back', async () => {
    watchErrors();

    const inventory = components(12);

    const { user, container } = await openInventory(
      inventoryPath('junit', { component_limit: '10' }),
      { inventory }
    );

    await waitFor(() => expect(rows()).toHaveLength(10));

    refuse(SbomEndpoints.inventory(), { offset: '10' });
    await user.click(screen.getByRole('button', { name: akMT('next') }));

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.componentInventory.noResultsTitle'))).toBeNull();
    expect(pagination(container)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(rows()).toHaveLength(10));
  });

  it('says nothing of an earlier failure when the reader comes back to a search', async () => {
    const notify = watchErrors();
    const [component] = components(1);

    const { user, queryClient } = await openInventory(inventoryPath('junit'), {
      inventory: [component],
    });

    await waitFor(() => expect(rows()).toHaveLength(1));

    refuse(SbomEndpoints.inventory());
    await queryClient.refetchQueries({ type: 'active' });
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.inventory()), () =>
        HttpResponse.json({ count: 1, next: null, previous: null, results: [component] })
      )
    );

    const box = await searchBox();

    await user.type(box, '5');
    await waitFor(() => expect(query('sbom-list-state')).toBeNull());
    await user.type(box, '{Backspace}');
    await waitFor(() => expect(query('sbom-list-state')).toBeNull());

    expect(rows()).toHaveLength(1);
    expect(notify).toHaveBeenCalledTimes(1);
  });
});

describe('refused apps in the SBOM component inventory drawer', () => {
  it('keeps the pages when a later one is refused, and does not say that no app was found', async () => {
    const notify = watchErrors();

    const { user, drawer } = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      inventoryProjects: apps(12),
    });

    await waitFor(() => expect(appRows()).toHaveLength(10));

    refuse(SbomEndpoints.inventoryProjects('*'), { offset: '10' });
    await user.click(within(drawer).getByRole('button', { name: akMT('next') }));

    expect(await within(drawer).findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(notify).toHaveBeenCalledExactlyOnceWith(REASON);

    expect(
      within(drawer).queryByText(akMT('sbomModule.componentInventory.noAppsFound'))
    ).toBeNull();

    await user.click(within(drawer).getByRole('button', { name: akMT('previous') }));
    await waitFor(() => expect(appRows()).toHaveLength(10));
  });

  it('leaves no pages of the latest scans when the history is refused', async () => {
    watchErrors();

    const { user, drawer } = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      inventoryProjects: apps(12),
    });

    await waitFor(() => expect(appRows()).toHaveLength(10));

    refuse(SbomEndpoints.inventoryProjects('*'));
    await user.click(await element('sbom-inventory-history'));

    expect(await within(drawer).findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(pagination(drawer)).toBeNull();
  });

  it('says nothing of a failure from an earlier opening', async () => {
    const notify = watchErrors();
    const [app] = apps(1);

    const { user } = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      inventoryProjects: [app],
    });

    await waitFor(() => expect(appRows()).toHaveLength(1));
    await closeDrawer(user);

    refuse(SbomEndpoints.inventoryProjects('*'));
    await pressFirstComponent(user);
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    await closeDrawer(user);

    server.use(
      http.get(buildAPITestURL(SbomEndpoints.inventoryProjects('*')), () =>
        HttpResponse.json({ count: 1, next: null, previous: null, results: [app] })
      )
    );

    await pressFirstComponent(user);
    await waitFor(() => expect(appRows()).toHaveLength(1));

    expect(notify).toHaveBeenCalledTimes(1);
  });
});
