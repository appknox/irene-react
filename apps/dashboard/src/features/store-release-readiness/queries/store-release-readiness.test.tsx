import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { FileEndpoints } from '@irene/api/services/file';
import { StoreReleaseReadinessEndpoints } from '@irene/api/services/store-release-readiness';
import { ENUMS } from '@irene/enums';

import {
  fileOptions,
  fileReportOptions,
  findingOptions,
  scanListOptions,
  scanOptions,
  storeReleaseReadinessKeys,
  useGenerateReportMutation,
  useOverrideFindingMutation,
  useRequestFeatureMutation,
  type ScanListParams,
} from '@/features/store-release-readiness/queries/store-release-readiness';

import {
  buildFile,
  buildStoreReleaseReadinessFinding,
  buildStoreReleaseReadinessReport,
  buildStoreReleaseReadinessScan,
} from '@tests/factories';

import { buildAPITestURL, server } from '@tests/server';

/** The envelope the server wraps a list in. */
const asPage = <T,>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

const ALL_PARAMS: ScanListParams = { limit: 12, offset: 0, query: '', platform: -1, verdict: -1 };

/** A hook wrapper with its own cache, so a test can spy on the client it uses. */
function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { queryClient, wrapper };
}

describe('storeReleaseReadinessKeys', () => {
  it('keys every scan-list page apart', () => {
    expect(storeReleaseReadinessKeys.scanList({ ...ALL_PARAMS, offset: 0 })).not.toEqual(
      storeReleaseReadinessKeys.scanList({ ...ALL_PARAMS, offset: 12 })
    );
  });

  it('builds every key on the shared root', () => {
    const root = storeReleaseReadinessKeys.all();

    for (const key of [
      storeReleaseReadinessKeys.scans(),
      storeReleaseReadinessKeys.scanList(ALL_PARAMS),
      storeReleaseReadinessKeys.scan(1),
      storeReleaseReadinessKeys.finding(1),
      storeReleaseReadinessKeys.fileReport(1),
      storeReleaseReadinessKeys.file(1),
    ]) {
      expect(key.slice(0, root.length)).toEqual(root);
    }
  });
});

describe('scanListOptions', () => {
  it('drops platform and verdict when they are -1', async () => {
    const scan = buildStoreReleaseReadinessScan();
    let requested: URL | undefined;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
        requested = new URL(request.url);

        return HttpResponse.json(asPage([scan]));
      })
    );

    const { queryClient } = createWrapper();
    const page = await queryClient.fetchQuery(scanListOptions(ALL_PARAMS));

    expect(requested?.searchParams.has('platform')).toBe(false);
    expect(requested?.searchParams.has('verdict')).toBe(false);
    expect(requested?.searchParams.has('search')).toBe(false);
    expect(page.items.map(({ id }) => id)).toEqual([scan.id]);
  });

  it('sends the platform, verdict and search that are set', async () => {
    let requested: URL | undefined;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
        requested = new URL(request.url);

        return HttpResponse.json(asPage([]));
      })
    );

    const { queryClient } = createWrapper();

    await queryClient.fetchQuery(
      scanListOptions({
        limit: 12,
        offset: 24,
        query: 'bank',
        platform: ENUMS.PLATFORM.IOS,
        verdict: ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK,
      })
    );

    expect(requested?.searchParams.get('offset')).toBe('24');
    expect(requested?.searchParams.get('search')).toBe('bank');
    expect(requested?.searchParams.get('platform')).toBe(String(ENUMS.PLATFORM.IOS));

    expect(requested?.searchParams.get('verdict')).toBe(
      String(ENUMS.STORE_RELEASE_VERDICT.LOW_REJECTION_RISK)
    );
  });
});

describe('detail options', () => {
  it('reads a scan, a finding, a file report and a file by id', async () => {
    const scan = buildStoreReleaseReadinessScan();
    const finding = buildStoreReleaseReadinessFinding();
    const report = buildStoreReleaseReadinessReport();
    const file = buildFile();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
        HttpResponse.json(scan)
      ),
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(finding.id)), () =>
        HttpResponse.json(finding)
      ),
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(file.id)), () =>
        HttpResponse.json(report)
      ),
      http.get(buildAPITestURL(FileEndpoints.file(file.id)), () => HttpResponse.json(file))
    );

    const { queryClient } = createWrapper();

    expect((await queryClient.fetchQuery(scanOptions(scan.id))).id).toBe(scan.id);
    expect((await queryClient.fetchQuery(findingOptions(finding.id))).id).toBe(finding.id);
    expect((await queryClient.fetchQuery(fileReportOptions(file.id))).id).toBe(report.id);
    expect((await queryClient.fetchQuery(fileOptions(file.id))).id).toBe(String(file.id));
  });
});

describe('useOverrideFindingMutation', () => {
  it('override invalidates the finding and its scan, not the list', async () => {
    const finding = buildStoreReleaseReadinessFinding();
    const scan = buildStoreReleaseReadinessScan();
    let sentBody: unknown;

    server.use(
      http.put(
        buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)),
        async ({ request }) => {
          sentBody = await request.json();

          return HttpResponse.json({});
        }
      )
    );

    const { queryClient, wrapper } = createWrapper();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

    const { result } = renderHook(() => useOverrideFindingMutation(finding.id, scan.id), {
      wrapper,
    });

    result.current.mutate('  a reason ');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(sentBody).toEqual({ comment: '  a reason ' });

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);

    expect(keys).toEqual([
      storeReleaseReadinessKeys.finding(finding.id),
      storeReleaseReadinessKeys.scan(scan.id),
    ]);
  });
});

describe('useGenerateReportMutation', () => {
  it('refetches the file report once the PDF is requested', async () => {
    const report = buildStoreReleaseReadinessReport();
    const fileId = buildFile().id;

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)), () =>
        HttpResponse.json({ success: true })
      )
    );

    const { queryClient, wrapper } = createWrapper();
    const refetch = vi.spyOn(queryClient, 'refetchQueries');

    const { result } = renderHook(() => useGenerateReportMutation(fileId), { wrapper });

    result.current.mutate(report.id);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(refetch).toHaveBeenCalledWith({
      queryKey: storeReleaseReadinessKeys.fileReport(fileId),
    });
  });
});

describe('useRequestFeatureMutation', () => {
  it('posts the feature request', async () => {
    let posted = false;

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () => {
        posted = true;

        return HttpResponse.json({});
      })
    );

    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useRequestFeatureMutation(), { wrapper });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(posted).toBe(true);
  });
});
