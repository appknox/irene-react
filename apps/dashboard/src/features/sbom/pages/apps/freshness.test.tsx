import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { SBOM_SCAN_STATUS, SbomEndpoints, type ApiSbomFile } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  buildScan,
  element,
  mockScan,
  rows,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildApiSbomProject } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const { COMPLETED, IN_PROGRESS } = SBOM_SCAN_STATUS;
const APPS = '/dashboard/sbom/apps';

/** A running scan, and what the server answers of it at one status. */
function buildRunningScan() {
  const scan = buildScan({ status: IN_PROGRESS, completed_at: null });

  const answer = (status: ApiSbomFile['status']) => {
    const file = { ...scan.file, status };

    const project = {
      ...scan.project,
      latest_sb_file: file.id,
      latest_sb_file_detail: file,
    };

    return mockScan({ ...scan, project, file }, { projects: [project], projectFiles: [file] });
  };

  return { scan, answer };
}

const push = (id: ApiSbomFile['id']) => act(() => publishWebsocketRecord('sbom-file', { id }));

const chipOf = (key: 'completed' | 'inProgress') =>
  within(rows()[0]).findByText(akMT(`chipStatus.${key}`));

const lists = [
  { name: 'the apps list', pathOf: () => APPS, request: 'projects' },
  {
    name: 'past analyses',
    pathOf: (id: number | string) => `${APPS}/${id}/scans`,
    request: 'projectFiles',
  },
] as const;

describe.each(lists)('a scan the server pushes, on $name', ({ pathOf, request }) => {
  it('shows its new status while the list is open', async () => {
    const { scan, answer } = buildRunningScan();

    answer(IN_PROGRESS);
    await renderAtRoute(pathOf(scan.project.id));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(await chipOf('inProgress')).toBeVisible();

    const after = answer(COMPLETED);

    push(scan.file.id);

    expect(await chipOf('completed')).toBeVisible();
    expect(after[request]).toHaveBeenCalledOnce();
  });

  it('shows its new status on the way back from its details, however recently the list was read', async () => {
    const { scan, answer } = buildRunningScan();

    answer(IN_PROGRESS);

    const { router } = await renderAtRoute(pathOf(scan.project.id));

    await waitFor(() => expect(rows()).toHaveLength(1));
    await userEvent.click(await chipOf('inProgress'));
    await element('sbom-scan-status-panel', 'in-progress');

    const after = answer(COMPLETED);

    push(scan.file.id);
    await element('sbom-scan-overview');
    expect(after[request]).not.toHaveBeenCalled();

    act(() => router.history.back());

    await waitFor(() => expect(router.state.location.pathname).toBe(pathOf(scan.project.id)));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(await chipOf('completed')).toBeVisible();
    expect(after[request]).toHaveBeenCalledOnce();
  });

  it('opens on its details as they are now, when they were read before the push', async () => {
    const { scan, answer } = buildRunningScan();

    answer(IN_PROGRESS);

    const { router } = await renderAtRoute(pathOf(scan.project.id));

    await waitFor(() => expect(rows()).toHaveLength(1));
    await userEvent.click(await chipOf('inProgress'));
    await element('sbom-scan-status-panel', 'in-progress');
    act(() => router.history.back());
    await waitFor(() => expect(rows()).toHaveLength(1));

    answer(COMPLETED);
    push(scan.file.id);

    await userEvent.click(await chipOf('completed'));

    expect(await element('sbom-scan-overview')).toBeVisible();
  });

  it('answers a run of pushes with one read on its way and one after it', async () => {
    const { scan, answer } = buildRunningScan();

    answer(IN_PROGRESS);
    await renderAtRoute(pathOf(scan.project.id));
    await waitFor(() => expect(rows()).toHaveLength(1));

    const asked = vi.fn();
    const url = request === 'projects' ? SbomEndpoints.projects() : SbomEndpoints.projectFiles('*');

    /* The first read is answered as things stood when it was sent, before the last push. */
    answer(COMPLETED);

    server.use(
      http.get(buildAPITestURL(url), async () => {
        asked();

        if (asked.mock.calls.length > 1) {
          return undefined;
        }

        await delay(100);

        const stale = { ...scan.file };

        return HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [
            request === 'projects'
              ? { ...scan.project, latest_sb_file: stale.id, latest_sb_file_detail: stale }
              : stale,
          ],
        });
      })
    );

    for (let pushed = 0; pushed < 10; pushed += 1) {
      push(scan.file.id);
    }

    expect(await chipOf('completed')).toBeVisible();
    expect(asked).toHaveBeenCalledTimes(2);
  });
});

describe('an app whose latest scan the server names by its id alone', () => {
  const appWithBareId = (scan: ReturnType<typeof buildScan>) => ({
    ...scan.project,
    latest_sb_file: scan.file.id,
    latest_sb_file_detail: null,
  });

  it('is listed with the status of that scan, and opens it', async () => {
    const scan = buildScan({ status: COMPLETED });

    const carried = buildApiSbomProject({
      latest_sb_file: scan.file.id,
      latest_sb_file_detail: scan.file,
    });

    const none = buildApiSbomProject({ latest_sb_file: null, latest_sb_file_detail: null });
    const spies = mockScan(scan, { projects: [appWithBareId(scan), carried, none] });
    const { router } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(await chipOf('completed')).toBeVisible();
    expect(within(rows()[2]).getByText(akMT('chipStatus.neverInitiated'))).toBeVisible();
    expect(spies.file).toHaveBeenCalledOnce();

    await userEvent.click(within(rows()[0]).getByText(scan.project.package_name));

    await waitFor(() => expect(router.state.location.pathname).toBe(scan.path));
  });

  it('has its report opened from its menu', async () => {
    const scan = buildScan({ status: COMPLETED });

    const spies = mockScan(scan, { projects: [appWithBareId(scan)] });

    await renderAtRoute(APPS);
    await waitFor(() => expect(rows()).toHaveLength(1));
    await chipOf('completed');

    await userEvent.click(within(rows()[0]).getByRole('button', { name: akMT('actions') }));
    await userEvent.click(await screen.findByText(akMT('sbomModule.viewReport')));

    expect(await screen.findByText(akMT('sbomModule.scanReports'))).toBeVisible();

    await waitFor(() =>
      expect(spies.fileReports.mock.calls[0]?.[0].url.pathname).toContain(`/${scan.file.id}/`)
    );
  });

  it('shows a dash, and never that it was not scanned, while the scan is read or when it is refused', async () => {
    const scan = buildScan({ status: COMPLETED });

    mockScan(scan, { projects: [appWithBareId(scan)] });

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.file('*')),
        () => new HttpResponse(null, { status: 403 })
      )
    );

    const { queryClient } = await renderAtRoute(APPS);

    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(screen.queryByText(akMT('chipStatus.neverInitiated'))).toBeNull();

    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(screen.queryByText(akMT('chipStatus.neverInitiated'))).toBeNull();
    expect(within(rows()[0]).getAllByText('-')).toHaveLength(2);
  });
});
