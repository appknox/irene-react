import { act, cleanup } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';

import { Sbom } from '@/embed/pages/sbom';
import { renderWithProviders } from '@tests/render';

const COMPONENT_PAGE = /\/components\/([^/]+)\/([^/]+)\/(?:overview|vulnerabilities)$/;

/** The SBOM addresses irene draws itself. */
const isDrawnByHost = (pathname: string) => pathname.endsWith('/component-inventory');

/** What irene keys its mount by: the component and parent for both tabs of the details, else the page. */
const mountKeyOf = (pathname: string) => {
  const [, componentId, parentId] = COMPONENT_PAGE.exec(pathname) ?? [];

  return componentId ? `${componentId}:${parentId}` : pathname;
};

const currentAddress = () => `${window.location.pathname}${window.location.search}`;

/**
 * Mounts the screen under a stand-in for irene's router, which keeps what
 * matters to two routers sharing an address:
 *
 * - it drops a request for the address it believes it is on (`react-component.ts`);
 * - it does not hear of an address React writes, only of Back and Forward;
 * - it writes no entry whose state already names the address (Ember's `HistoryLocation`);
 * - it keeps the mount until its own key changes.
 *
 * @param address - Where irene is when it mounts the screen.
 * @returns What irene believes, what it was asked for and how often it mounted the screen.
 */
export function mountUnderHost(address: string) {
  let believed = address;
  const redraw = vi.fn<(address: string) => void>();

  const mounted = vi.fn<(key: string) => void>();

  const enter = (next: string) => {
    believed = next;
    redraw(next);
  };

  const asked = vi.fn((next: string) => {
    if (next === believed) {
      return;
    }

    if (window.history.state?.path !== next) {
      window.history.pushState({ path: next }, '', next);
    }

    act(() => enter(next));
  });

  const followBrowser = () => act(() => enter(currentAddress()));

  function MountedSbom({ mountKey }: Readonly<{ mountKey: string }>) {
    useEffect(() => mounted(mountKey), [mountKey]);

    return <Sbom />;
  }

  function Host() {
    const [url, setUrl] = useState(address);
    const { pathname } = new URL(url, window.location.origin);
    const key = mountKeyOf(pathname);

    redraw.mockImplementation(setUrl);

    return isDrawnByHost(pathname) ? (
      <p data-test-host-page={pathname} />
    ) : (
      <MountedSbom key={key} mountKey={key} />
    );
  }

  window.history.pushState({ path: address }, '', address);

  /* irene's listener is there first, as its router starts before it mounts anything. */
  window.addEventListener('popstate', followBrowser);
  setHostNavigation(asked);

  const rendered = renderWithProviders(<Host />);

  return {
    ...rendered,
    asked,
    mounted,
    believes: () => believed,

    /** Takes irene and the screen down. */
    leave: () => {
      cleanup();
      window.removeEventListener('popstate', followBrowser);
      setHostNavigation(undefined);
      window.history.replaceState(null, '', '/');
    },
  };
}
