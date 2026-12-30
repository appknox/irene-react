import { renderHook, screen, waitFor } from '@testing-library/react';
import { AxiosError, AxiosHeaders } from 'axios';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SbomEndpoints, type ApiSbomComponent } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildComponents,
  buildParent,
  control,
  mockDependencies,
  nodeRow,
  nodeRows,
  renderTree,
} from '@tests/sbom-component-tree';

import { useLoadFailedToast } from '@/features/sbom/components/component-tree/use-load-failed-toast';
import { element, setUpScanDetailsSession } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

setUpScanDetailsSession();

const notify = vi.fn<(message: unknown) => string>(() => '');

beforeEach(() => {
  notify.mockClear();
  vi.spyOn(akNotify, 'error').mockImplementation(notify);
});

const { FORBIDDEN, INTERNAL_SERVER_ERROR } = HTTP_STATUS_CODES;

/** Refuses every dependencies request, and counts them. */
function refuseDependencies(status: number = FORBIDDEN) {
  const asked = vi.fn();

  server.use(
    http.get(buildAPITestURL(SbomEndpoints.componentDependencies('*')), () => {
      asked();

      return HttpResponse.json({}, { status });
    })
  );

  return asked;
}

async function openRoots(roots: ReturnType<typeof buildParent>[]) {
  const tree = await renderTree(roots);

  tree.render();

  /* One press opens or closes the node. */
  const press = async (...ids: ApiSbomComponent['id'][]) =>
    tree.user.click(control(await nodeRow(...ids), 'sbom-tree-expander'));

  return { ...tree, press };
}

const toasts = (count: number) =>
  waitFor(() => {
    expect(notify).toHaveBeenCalledTimes(count);
    expect(notify).toHaveBeenLastCalledWith(akMT('sbomModule.componentsLoadFailed'));
  });

describe('SbomComponentTree refused dependencies', () => {
  it('says it once when a later page fails, and not again when reopened and answered', async () => {
    const root = buildParent();
    const children = buildComponents(2);
    const dependencies = new Map([[root.id, children]]);
    const { user, press } = await openRoots([root]);

    mockDependencies(dependencies, undefined, 1);
    await press(root.id);
    await waitFor(() => expect(nodeRows()).toHaveLength(2));

    refuseDependencies();
    await user.click(await element('sbom-tree-view-more'));
    await toasts(1);
    expect(nodeRows()).toHaveLength(2);

    const answered = mockDependencies(dependencies, undefined, 1);

    await press(root.id);
    await press(root.id);
    await waitFor(() => expect(answered).toHaveBeenCalled());
    await user.click(await element('sbom-tree-view-more'));
    await waitFor(() => expect(nodeRows()).toHaveLength(3));

    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('says it once for each failed request when reopened with the server still failing', async () => {
    const root = buildParent();
    const { press } = await openRoots([root]);
    const asked = refuseDependencies();

    await press(root.id);
    await toasts(1);

    await press(root.id);
    await press(root.id);
    await toasts(2);
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it('says it once when the same component is open under two parents', async () => {
    const shared = buildParent();
    const roots = [buildParent(), buildParent()];
    const { press } = await openRoots(roots);

    mockDependencies(new Map(roots.map((root) => [root.id, [shared]])));

    for (const root of roots) {
      await press(root.id);
    }

    await nodeRow(roots[1].id, shared.id);

    const asked = refuseDependencies();

    await press(roots[0].id, shared.id);
    await toasts(1);
    await press(roots[1].id, shared.id);
    await toasts(2);

    expect(asked).toHaveBeenCalledTimes(2);
  });

  it('says it once when both parents of an open component see the same failure', async () => {
    const shared = buildParent();
    const roots = [buildParent(), buildParent()];
    const { user, press } = await openRoots(roots);
    const byParent = new Map(roots.map((root) => [root.id, [shared]]));

    mockDependencies(byParent.set(shared.id, buildComponents(2)), undefined, 1);

    for (const root of roots) {
      await press(root.id);
      await press(root.id, shared.id);
    }

    await waitFor(() => expect(nodeRows()).toHaveLength(6));

    const asked = refuseDependencies();

    await user.click(screen.getAllByText(akMT('viewMore'))[0]);
    await toasts(1);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('says nothing when a retry succeeds', async () => {
    const root = buildParent();
    const { press } = await openRoots([root]);

    mockDependencies(new Map([[root.id, buildComponents(1)]]));

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.componentDependencies('*')),
        () => HttpResponse.json({}, { status: INTERNAL_SERVER_ERROR }),
        { once: true }
      )
    );

    await press(root.id);

    await waitFor(() => expect(nodeRows()).toHaveLength(2));
    expect(notify).not.toHaveBeenCalled();
  });

  it('leaves a rate limit to the countdown', () => {
    const limited = new AxiosError(
      'Too many requests',
      AxiosError.ERR_BAD_REQUEST,
      undefined,
      null,
      {
        data: null,
        status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS,
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
      }
    );

    renderHook(() => useLoadFailedToast(limited));

    expect(notify).not.toHaveBeenCalled();
  });

  it('says nothing about an aborted request', () => {
    const aborted = new AxiosError('canceled', AxiosError.ECONNABORTED);

    renderHook(() => useLoadFailedToast(aborted));

    expect(notify).not.toHaveBeenCalled();
  });
});
