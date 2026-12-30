import { act, cleanup } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { vi } from 'vitest';

import { setHostNavigation } from '@irene/ember-bridge/host-navigation';

import { Sbom } from '@/embed/pages/sbom';
import { renderWithProviders } from '@tests/render';
import { INVENTORY, inventoryPath } from '@tests/sbom-component-inventory';

const APPS = '/dashboard/sbom/apps';

const COMPONENT_PAGE = /\/components\/([^/]+)\/([^/]+)\/(?:overview|vulnerabilities)$/;

/** Whether irene draws the page at an address itself. */
const isDrawnByHost = (pathname: string) => !pathname.startsWith('/dashboard/sbom/');

/**
 * What irene keys its mount by: the component and parent for both tabs of the details, the move
 * that led there for the inventory and the apps list, else the page.
 */
const mountKeyOf = (pathname: string, moves: number) => {
  const [, componentId, parentId] = COMPONENT_PAGE.exec(pathname) ?? [];

  if (pathname === INVENTORY || pathname === APPS) {
    return `${pathname}:${moves}`;
  }

  return componentId ? `${componentId}:${parentId}` : pathname;
};

/** A text as irene writes it into the address: quoted where React's router would read it as JSON. */
const asAddressText = (text: string) => {
  try {
    JSON.parse(text);

    return JSON.stringify(text);
  } catch {
    return text;
  }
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
 * @returns What irene believes, what it was asked for, how often it mounted the screen and what
 * presses a notification of a component or "SCA" in the sidebar.
 */
export function mountUnderHost(address: string) {
  let believed = address;
  const redraw = vi.fn<(address: string) => void>();
  let moves = 0;

  const mounted = vi.fn<(key: string) => void>();

  const enter = (next: string) => {
    believed = next;
    moves += 1;
    redraw(next);
  };

  /* Moves to an address, whatever irene believes. */
  const moveTo = (next: string) => {
    if (window.history.state?.path !== next) {
      window.history.pushState({ path: next }, '', next);
    }

    act(() => enter(next));
  };

  const open = (next: string) => {
    if (next !== believed) {
      moveTo(next);
    }
  };

  const asked = vi.fn(open);

  const followBrowser = () => {
    if (currentAddress() !== believed) {
      act(() => enter(currentAddress()));
    }
  };

  function MountedSbom({ mountKey }: Readonly<{ mountKey: string }>) {
    useEffect(() => mounted(mountKey), [mountKey]);

    return <Sbom />;
  }

  function Host() {
    const [{ url, move }, setPage] = useState({ url: address, move: moves });
    const { pathname } = new URL(url, window.location.origin);
    const key = mountKeyOf(pathname, move);

    redraw.mockImplementation((next) => setPage({ url: next, move: moves }));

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

    /** Presses irene's notification of a component, which searches the inventory for it (`services/sbom-inventory.ts`). */
    pressNotification: (component: string) => moveTo(inventoryPath(asAddressText(component))),

    /** Presses "SCA" in irene's sidebar, which asks for the first page of the filters irene holds. */
    pressSca: (address = `${APPS}?app_offset=0`) => open(address),

    /** Takes irene and the screen down. */
    leave: () => {
      cleanup();
      window.removeEventListener('popstate', followBrowser);
      setHostNavigation(undefined);
      window.history.replaceState(null, '', '/');
    },
  };
}
