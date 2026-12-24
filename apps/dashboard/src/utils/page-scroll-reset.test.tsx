import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  type AnyRouter,
} from '@tanstack/react-router';

import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DASHBOARD_MAIN_SCROLL_CONTAINER_ID } from '@/layouts/dashboard-layout/scroll-container';
import { ireneDashboardRouter } from '@/router';

import { createPageScrollReset } from './page-scroll-reset';

/** A layout that scrolls its pages in a container of its own, as the dashboard's does. */
function ScrollingLayout() {
  return (
    <main id="scroll-container">
      <Outlet />
    </main>
  );
}

/**
 * A router of two pages, the second reading a filter from its search, that
 * resets the layout's container the way the app's router does.
 *
 * @returns The router, ready to render.
 */
function createTwoPageRouter() {
  const scrollReset = createPageScrollReset(() => document.getElementById('scroll-container'));
  const rootRoute = createRootRoute({ component: ScrollingLayout });

  const pages = ['first', 'second'].map((name) =>
    createRoute({
      getParentRoute: () => rootRoute,
      path: `/${name}`,
      validateSearch: (search: Record<string, unknown>) => search,
      component: () => <p>{name}</p>,
    })
  );

  const router: AnyRouter = createRouter({
    routeTree: rootRoute.addChildren(pages),
    history: createMemoryHistory({ initialEntries: ['/first'] }),
    scrollRestoration: true,
    scrollToTopSelectors: [scrollReset.selector],
  });

  scrollReset.follow(router);

  return router;
}

/** The layout's container, with its scrolling recorded. */
const container = () => {
  const element = document.getElementById('scroll-container');

  if (!element) {
    throw new Error('The layout has not drawn its container');
  }

  return element;
};

describe('createPageScrollReset', () => {
  const scrollTo = vi.fn<(options?: ScrollToOptions | number, y?: number) => void>();

  beforeEach(() => {
    scrollTo.mockReset();
    Element.prototype.scrollTo = scrollTo;
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'scrollTo');
  });

  it('takes the container back to the top when another page opens', async () => {
    const router = createTwoPageRouter();

    render(<RouterProvider router={router} />);
    await screen.findByText('first');
    scrollTo.mockClear();

    act(() => router.history.push('/second'));
    await screen.findByText('second');

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(scrollTo.mock.contexts).toContain(container());
  });

  it('leaves the container where it is when only the search changes', async () => {
    const router = createTwoPageRouter();

    render(<RouterProvider router={router} />);
    await screen.findByText('first');

    act(() => router.history.push('/second'));
    await screen.findByText('second');
    scrollTo.mockClear();

    act(() => router.history.push('/second?status=failed'));

    await waitFor(() =>
      expect(router.state.resolvedLocation?.search).toEqual({ status: 'failed' })
    );

    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("the app's router", () => {
  afterEach(() => document.getElementById(DASHBOARD_MAIN_SCROLL_CONTAINER_ID)?.remove());

  it("resets the layout's main container, which is where the signed-in pages scroll", () => {
    const main = document.createElement('main');

    main.id = DASHBOARD_MAIN_SCROLL_CONTAINER_ID;
    document.body.append(main);

    const selectors = ireneDashboardRouter.options.scrollToTopSelectors ?? [];

    expect(
      selectors.map((selector) => (typeof selector === 'function' ? selector() : selector))
    ).toEqual([main]);
  });
});
