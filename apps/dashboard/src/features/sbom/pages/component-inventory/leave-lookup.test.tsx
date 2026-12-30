import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { akNotify } from '@irene/ui/notify';

import {
  answerLookup,
  appRows,
  componentPageOf,
  INVENTORY,
  openApps,
  overviewOf,
  sameAs,
} from '@tests/sbom-component-inventory';

import { buildApiSbomInventoryComponent, buildApiSbomProject } from '@tests/factories';
import { buildGate } from '@tests/sbom-component-tree';
import { query, setUpScanDetailsSession } from '@tests/sbom-scan-details';

setUpScanDetailsSession();

const watchErrors = () => vi.spyOn(akNotify, 'error').mockReturnValue('');

describe('leaving a lookup of the SBOM component inventory unfinished', () => {
  /** Two apps, the first of which is looked up only once its gate is open. */
  async function openWithSlowFirst() {
    const component = buildApiSbomInventoryComponent();
    const [slowMatch, quickMatch] = [sameAs(component), sameAs(component)];
    const [slowApp, quickApp] = [buildApiSbomProject(), buildApiSbomProject()];
    const { gate, open } = buildGate();
    const answered = vi.fn();
    const opened = await openApps(component, [slowApp, quickApp]);

    answerLookup(async ({ fileId }) => {
      if (fileId !== String(slowApp.latest_sb_file)) {
        return componentPageOf([quickMatch]);
      }

      await gate;
      answered();

      return componentPageOf([slowMatch]);
    });

    const finish = async () => {
      open();
      await waitFor(() => expect(answered).toHaveBeenCalled());
      /* Long enough for an answer still listened to to be acted on. */
      await act(async () => await new Promise((resolve) => setTimeout(resolve, 50)));
    };

    return { ...opened, quickApp, quickMatch, finish };
  }

  it('opens the app pressed last', async () => {
    const opened = await openWithSlowFirst();

    await opened.user.click(appRows()[0]);
    await opened.user.click(appRows()[1]);

    const expected = overviewOf(
      opened.quickApp.id,
      opened.quickApp.latest_sb_file,
      opened.quickMatch.id
    );

    await waitFor(() => expect(opened.router.state.location.pathname).toBe(expected));
    await opened.finish();
    expect(opened.router.state.location.pathname).toBe(expected);
  });

  it('stays on the page, and says nothing, once the drawer is closed', async () => {
    const notify = watchErrors();
    const opened = await openWithSlowFirst();

    await opened.user.click(appRows()[0]);
    await opened.user.keyboard('{Escape}');
    await waitFor(() => expect(query('sbom-inventory-drawer')).toBeNull());
    await opened.finish();

    expect(opened.router.state.location.pathname).toBe(INVENTORY);
    expect(notify).not.toHaveBeenCalled();
  });

  it('moves nobody back once the page is left', async () => {
    const notify = watchErrors();
    const opened = await openWithSlowFirst();

    await opened.user.click(appRows()[0]);
    await act(async () => await opened.router.navigate({ to: '/dashboard/sbom/apps' }));
    await opened.finish();

    expect(opened.router.state.location.pathname).toBe('/dashboard/sbom/apps');
    expect(notify).not.toHaveBeenCalled();
  });
});
