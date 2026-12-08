import {
  createRootRoute,
  createRoute,
  Outlet,
  type AnyRoute,
  type RouteComponent,
} from '@tanstack/react-router';

import type { ComponentType } from 'react';

import { getStoredSession } from '@irene/api/utils/session';

import { EmbeddedScreen } from './embedded-screen';

/** One page of a screen. */
export interface ScreenPage {
  /** Path relative to the screen's base. */
  path: string;

  /** Left out for a page that only redirects. */
  component?: RouteComponent;

  /** Where a page sends the reader on instead of drawing, or guards itself. */
  beforeLoad?: AnyRoute['options']['beforeLoad'];

  /** Passed to the route untouched, so a new kind of static data needs no change here. */
  staticData?: AnyRoute['options']['staticData'];
}

/** What a screen declares about itself. */
export interface ScreenDefinition {
  /** The address every page of this screen sits under. */
  basePath: string;

  /** The page it opens when the address names none of its own. */
  defaultPath: string;

  /** The frame the pages sit in. Left out, they sit under the base with nothing around them. */
  layout?: RouteComponent;

  /** What the base route says about itself, which the pages under it inherit. */
  staticData?: AnyRoute['options']['staticData'];

  /** Branches under the base that belong to another screen. */
  handedOverPaths?: readonly string[];

  /**
   * Which of the host's routes serves an address, which decides how the address
   * is written: replaced within one of them, pushed when crossing into another.
   * Left out, the whole screen counts as one host route.
   */
  hostRouteOf?: (pathname: string) => string;

  pages: readonly ScreenPage[];

  /** Pages the host puts outside the screen's frame, which name their address in full. */
  extraRoutes?: (signedIn: AnyRoute, base: AnyRoute) => readonly AnyRoute[];
}

/**
 * Builds a route per page under one parent.
 *
 * The search is taken as it comes rather than validated: a page reads what it
 * knows by name, and the host's own address may carry parameters of its own.
 *
 * @param parent - What the pages hang off.
 * @param pages - The pages to build.
 * @returns One route per page.
 */
export function createScreenPages(parent: AnyRoute, pages: readonly ScreenPage[]): AnyRoute[] {
  return pages.map(({ path, component, beforeLoad, staticData }) =>
    createRoute({
      getParentRoute: () => parent,
      path,
      component,
      beforeLoad,
      validateSearch: (search: Record<string, unknown>) => search,
      staticData,
    })
  );
}

/**
 * Turns a screen's declaration into the component a host mounts.
 *
 * Every embedded screen needs the same scaffolding — a root route, a signed-in
 * route, an opening address, the push-or-replace rule. It is built here so a
 * migration declares its pages and writes none of it.
 *
 * @param definition - Where the screen lives and what pages it holds.
 * @returns The component to register in `EMBEDDABLE_PAGES`.
 */
export function createEmbeddedScreen(definition: ScreenDefinition): ComponentType {
  const {
    basePath,
    defaultPath,
    layout,
    staticData,
    handedOverPaths = [],
    pages,
    extraRoutes,
  } = definition;

  const hostRouteOf = definition.hostRouteOf ?? (() => basePath);

  const drawsAddress = (pathname: string) =>
    pathname.startsWith(basePath) &&
    !handedOverPaths.some((handedOver) => pathname.startsWith(handedOver));

  const resolveOpeningAddress = () => {
    const { pathname, search } = window.location;

    return drawsAddress(pathname) ? `${pathname}${search}` : defaultPath;
  };

  const rootRoute = createRootRoute({ component: Outlet });

  /* Matches no path of its own; it is here so the pages find the session where they look. */
  const signedInRoute = createRoute({
    getParentRoute: () => rootRoute,
    id: '_authenticated',
    beforeLoad: () => ({ session: getStoredSession() }),
  });

  /* Carries the base path, so a page never repeats it. */
  const baseRoute = createRoute({
    getParentRoute: () => signedInRoute,
    path: basePath,
    component: layout ?? Outlet,
    staticData,
  });

  const routeTree = rootRoute.addChildren([
    signedInRoute.addChildren([
      baseRoute.addChildren(createScreenPages(baseRoute, pages)),
      ...(extraRoutes?.(signedInRoute, baseRoute) ?? []),
    ]),
  ]);

  return function MountedScreen() {
    return (
      <EmbeddedScreen
        routeTree={routeTree}
        openingAddress={resolveOpeningAddress()}
        defaultAddress={defaultPath}
        hostRouteOf={hostRouteOf}
        drawsAddress={drawsAddress}
      />
    );
  };
}
