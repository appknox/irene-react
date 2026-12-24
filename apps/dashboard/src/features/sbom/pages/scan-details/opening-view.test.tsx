import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildScan,
  element,
  lastRequest,
  listRows,
  mockScan,
  openScan,
  query,
  setUpScanDetailsSession,
  vulnerable,
  type Scan,
} from '@tests/sbom-scan-details';

import { SBOM_REACHABILITY_SCAN_STATUS } from '@irene/api/services/sbom';
import { publishWebsocketRecord } from '@irene/websocket/signals';

const { IN_PROGRESS, COMPLETED } = SBOM_REACHABILITY_SCAN_STATUS;

setUpScanDetailsSession();

/** Answers with the scan's reachability completed, and pushes the scan as the server would. */
function completeReachability(scan: Scan) {
  const spies = mockScan({ ...scan, file: { ...scan.file, reachability_status: COMPLETED } });

  act(() => publishWebsocketRecord('sbom-file', { id: scan.file.id }));

  return spies;
}

const searchInput = () => document.querySelector<HTMLInputElement>('[data-test-sbom-scan-search]');

/** A running reachability, on the second page of a searched complete list. */
async function openRunningList() {
  const components = Array.from({ length: 30 }, () => vulnerable());
  const scan = buildScan({ reachability_status: IN_PROGRESS }, components);
  const opened = await openScan(scan, '?view_type=list&component_query=abc&component_offset=25');

  await waitFor(() => expect(listRows()).toHaveLength(5));
  await element('sbom-component-reachability', 'analyzing');

  return { scan, ...opened };
}

describe('SBOM view a scan opens on', () => {
  it('keeps the list, search and offset when reachability completes under the user', async () => {
    const { scan, spies, router } = await openRunningList();
    const after = completeReachability(scan);

    await waitFor(() => expect(query('sbom-component-reachability', 'analyzing')).toBeNull());

    expect(listRows()).toHaveLength(5);
    expect(searchInput()).toHaveValue('abc');
    expect(router.state.location.search).toMatchObject({ component_offset: 25 });
    expect(router.state.location.search).not.toHaveProperty('tab');

    const requests = [...spies.fileComponents.mock.calls, ...after.fileComponents.mock.calls];

    expect(requests.some(([request]) => request.params.has('has_reachability'))).toBe(false);
  });

  it('lands on Insights, then on Complete, when chosen after reachability completed', async () => {
    const { scan, user, router } = await openRunningList();
    const after = completeReachability(scan);

    await waitFor(() => expect(query('sbom-component-reachability', 'analyzing')).toBeNull());
    await user.click(await element('sbom-scan-view', 'insights'));
    await waitFor(() => expect(lastRequest(after)).toMatchObject({ has_reachability: 'true' }));

    expect(router.state.location.search).toMatchObject({ tab: 'insights' });

    await user.click(await element('sbom-scan-view', 'complete'));
    await waitFor(() => expect(query('sbom-column-filter', 'type')).not.toBeNull());

    expect(router.state.location.search).toMatchObject({ tab: 'complete' });
  });

  it('decides again for a different scan', async () => {
    const { router } = await openRunningList();
    const next = buildScan({ reachability_status: COMPLETED }, [vulnerable()]);
    const spies = mockScan(next);

    act(() => router.history.push(next.path));

    await waitFor(() => expect(lastRequest(spies)).toMatchObject({ has_reachability: 'true' }));
  });
});
