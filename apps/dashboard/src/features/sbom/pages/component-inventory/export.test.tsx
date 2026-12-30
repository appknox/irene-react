import { faker } from '@faker-js/faker';
import { act, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SBOM_COMPONENT_EXPORT_STATUS,
  SbomEndpoints,
  type ApiSbomComponentExport,
} from '@irene/api/services/sbom';

import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  inventoryPath,
  openInventory,
  openInventoryDrawer,
  pressFirstComponent,
} from '@tests/sbom-component-inventory';

import { buildApiSbomComponentExport, buildApiSbomInventoryComponent } from '@tests/factories';
import { rateLimitToasts } from '@tests/rate-limit';
import { buildGate } from '@tests/sbom-component-tree';
import { element, query, rows, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const { PENDING, IN_PROGRESS, COMPLETED, FAILED } = SBOM_COMPONENT_EXPORT_STATUS;

const openWindow = vi.fn();
const notify = vi.fn();

beforeEach(() => {
  openWindow.mockReset();
  notify.mockReset();
  vi.spyOn(window, 'open').mockImplementation(openWindow);
  vi.spyOn(akNotify, 'error').mockImplementation(notify);
});

const button = () => element('sbom-inventory-download');

const push = (record: ApiSbomComponentExport) =>
  act(() => publishWebsocketRecord('sbom-component-export', { ...record }));

const pendingExport = (overrides: Partial<ApiSbomComponentExport> = {}) =>
  buildApiSbomComponentExport({ status: PENDING, download_url: null, ...overrides });

/** The export the server finished, with its file. */
const finished = (
  { id }: ApiSbomComponentExport,
  overrides: Partial<ApiSbomComponentExport> = {}
) => buildApiSbomComponentExport({ id, status: COMPLETED, ...overrides });

/** Opens a drawer whose export is answered with a record, and asks for the file. */
async function startExport(componentExport: ApiSbomComponentExport) {
  const opened = await openInventoryDrawer(buildApiSbomInventoryComponent(), { componentExport });

  await opened.user.click(await button());
  await waitFor(() => expect(opened.spies.inventoryExport).toHaveBeenCalledTimes(1));

  return opened;
}

/** Lets the answer to the request be handled, which changes nothing on screen while the export runs. */
const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve, 50)));

describe('exporting an SBOM inventory component', () => {
  it('opens the file of an export the server answers as completed', async () => {
    const done = buildApiSbomComponentExport({ status: COMPLETED });

    const { drawer } = await startExport(done);

    await waitFor(() => expect(openWindow).toHaveBeenCalledWith(done.download_url, '_blank'));
    expect(openWindow).toHaveBeenCalledTimes(1);
    expect(notify).not.toHaveBeenCalled();

    expect(
      within(drawer).getByText(akMT('sbomModule.componentInventory.downloadXlsx'))
    ).toBeVisible();

    await waitFor(async () => expect(await button()).toBeEnabled());
  });

  it.each([
    ['pending', PENDING],
    ['in progress', IN_PROGRESS],
  ])('waits for the websocket to finish an export answered as %s', async (_, status) => {
    const started = pendingExport({ status });
    const done = finished(started);

    await startExport(started);
    await settle();
    expect(await button()).toBeDisabled();
    expect(await button()).toHaveAttribute('aria-busy', 'true');
    expect(openWindow).not.toHaveBeenCalled();

    /* The push may carry the id as text where the request answered a number. */
    push({ ...done, id: String(done.id) });

    expect(openWindow).toHaveBeenCalledWith(done.download_url, '_blank');
    expect(await button()).toBeEnabled();
  });

  it('leaves a push of another export, or of one still running, unanswered', async () => {
    const started = pendingExport({ id: 1 });

    await startExport(started);
    await settle();
    push(finished(pendingExport({ id: 2 })));
    push({ ...started, status: IN_PROGRESS });

    expect(openWindow).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(await button()).toBeDisabled();
  });

  it('opens the file of an export the websocket finished before the request was answered', async () => {
    const started = pendingExport();
    const done = finished(started);
    const { gate, open } = buildGate();
    const requested = vi.fn();
    const opened = await openInventoryDrawer(buildApiSbomInventoryComponent());

    server.use(
      http.post(buildAPITestURL(SbomEndpoints.inventoryExport('*')), async () => {
        requested();
        await gate;

        return HttpResponse.json(started);
      })
    );

    await opened.user.click(await button());
    await waitFor(() => expect(requested).toHaveBeenCalled());

    push(finished(pendingExport({ id: Number(started.id) + 1 })));
    push(done);
    expect(openWindow).not.toHaveBeenCalled();

    open();
    await waitFor(() => expect(openWindow).toHaveBeenCalledWith(done.download_url, '_blank'));
    expect(openWindow).toHaveBeenCalledTimes(1);
    expect(await button()).toBeEnabled();
  });

  it.each([
    ['failed', { status: FAILED }],
    ['completed without a file', { status: COMPLETED, download_url: null }],
  ])('says so when the export %s', async (_, overrides) => {
    const started = pendingExport();

    await startExport(started);
    await settle();
    push(finished(started, overrides));

    expect(notify).toHaveBeenCalledWith(akMT('sbomModule.componentInventory.exportFailed'));
    expect(openWindow).not.toHaveBeenCalled();
    expect(await button()).toBeEnabled();
  });

  it.each([
    ["the server's reason", { detail: faker.lorem.sentence() }],
    ['the retry message when it gives none', null],
  ])('shows %s when the export is refused, and can be asked again', async (_, body) => {
    const { user } = await openInventoryDrawer(buildApiSbomInventoryComponent());

    server.use(
      http.post(buildAPITestURL(SbomEndpoints.inventoryExport('*')), () =>
        HttpResponse.json(body, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    await user.click(await button());

    await waitFor(() =>
      expect(notify).toHaveBeenCalledWith(body?.detail ?? akMT('pleaseTryAgain'))
    );

    await waitFor(async () => expect(await button()).toBeEnabled());
  });

  it('leaves a rate limit to the countdown, and can be asked again', async () => {
    const { user } = await openInventoryDrawer(buildApiSbomInventoryComponent());
    const asked = vi.fn();

    server.use(
      http.post(buildAPITestURL(SbomEndpoints.inventoryExport('*')), () => {
        asked();

        return HttpResponse.json(null, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });
      })
    );

    await user.click(await button());

    await waitFor(() => expect(asked).toHaveBeenCalledOnce());
    await waitFor(async () => expect(await button()).toBeEnabled());
    await waitFor(() => expect(rateLimitToasts(notify).hasCountdown).toBe(true));
    expect(rateLimitToasts(notify).others).toEqual([]);
  });

  it('runs one export at a time, whichever component is open, and outlives the drawer', async () => {
    const started = pendingExport();
    const done = finished(started);

    const { user, spies } = await openInventory(inventoryPath('junit'), {
      inventory: [buildApiSbomInventoryComponent(), buildApiSbomInventoryComponent()],
      componentExport: started,
    });

    await pressFirstComponent(user);
    await user.click(await button());
    await waitFor(() => expect(spies.inventoryExport).toHaveBeenCalledTimes(1));

    await user.keyboard('{Escape}');
    await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
    await user.click(rows()[1]);
    expect(await button()).toBeDisabled();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
    push(done);
    expect(openWindow).toHaveBeenCalledWith(done.download_url, '_blank');

    await user.click(rows()[1]);
    expect(await button()).toBeEnabled();
  });

  it('is asked for once when the button is pressed twice', async () => {
    const { spies } = await openInventoryDrawer(buildApiSbomInventoryComponent(), {
      componentExport: pendingExport(),
    });

    const pressed = await button();

    /* Both presses arrive before the button is drawn as disabled. */
    act(() => {
      pressed.click();
      pressed.click();
    });

    await waitFor(() => expect(spies.inventoryExport).toHaveBeenCalled());
    await settle();
    expect(spies.inventoryExport).toHaveBeenCalledTimes(1);
  });

  it('is given up once the page is left', async () => {
    const started = pendingExport();
    const { router } = await startExport(started);

    await settle();
    await act(async () => await router.navigate({ to: '/dashboard/sbom/apps' }));
    push(finished(started));

    expect(openWindow).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('opens nothing when the request is answered after the page is left', async () => {
    const { gate, open } = buildGate();
    const answered = vi.fn();
    const { user, router } = await openInventoryDrawer(buildApiSbomInventoryComponent());

    server.use(
      http.post(buildAPITestURL(SbomEndpoints.inventoryExport('*')), async () => {
        await gate;
        answered();

        return HttpResponse.json(buildApiSbomComponentExport({ status: COMPLETED }));
      })
    );

    await user.click(await button());
    await act(async () => await router.navigate({ to: '/dashboard/sbom/apps' }));
    open();
    await waitFor(() => expect(answered).toHaveBeenCalled());
    await settle();

    expect(openWindow).not.toHaveBeenCalled();
  });
});
