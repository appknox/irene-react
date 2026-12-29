import { useMatches, useRouter, type AnyRouter } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';

import { openThroughHost } from '@irene/ember-bridge/host-navigation';

import {
  addressOfCrumb,
  saveTrail,
  trailFor,
  type AkTrailCrumb,
} from '@irene/ui/ak-route-breadcrumbs/helpers';

import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { AkLink } from '@irene/ui/ak-link';
import { AkRouterLink } from '@irene/ui/ak-router-link';

/**
 * Where one page sits, as its route declares it.
 *
 * A route declares what the page is called, the host's name for it, and the
 * page above it — spelled out rather than looked up, since that page may be one
 * the host draws itself. irene's controllers declare the same thing, and the
 * trail is built from them the same way: see `./helpers`.
 */
export type RouteBreadcrumb = AkTrailCrumb;

/**
 * What a route is given to work out its own step.
 *
 * Spelled out here rather than taken from an app's own router, so any app's
 * routes may declare a step. An app narrows it to its own types where it wants
 * them: the declaration is a method, so a narrower parameter is accepted.
 *
 * @interface RouteCrumbContext
 * @property {object} params - The path segments, which identify the record the page names.
 * @property {object} search - The query the page was asked for with.
 * @property {unknown} context - What the route guards put there.
 * @property {unknown} loaderData - Whatever this route's loader resolved, absent until it has.
 * @property {string} pathname - The URL this match stands for.
 */
export interface RouteCrumbContext {
  params: Record<string, string>;
  search: Record<string, unknown>;
  context: unknown;
  loaderData?: unknown;
  pathname: string;
}

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /**
     * Where the page sits, for the trail above it.
     *
     * A route names itself and the pages it hangs off, as irene's controllers
     * do, and the trail is assembled from the open route rather than written
     * out at the screen.
     */
    breadcrumb?(context: RouteCrumbContext): RouteBreadcrumb;
  }
}

/** One of the matches the open page is made of. */
type RouteMatch = ReturnType<typeof useMatches>[number];

/** An address with any trailing slash taken off, so two spellings of one address compare equal. */
const withoutTrailingSlash = (pathname: string) => pathname.replace(/\/$/, '');

/**
 * The address a route sits at, with the ids it was matched on written back in.
 *
 * @param pattern - The route's full path, which names its ids as `$name`.
 * @param ids - The ids the address was matched on, by name.
 * @returns The concrete address the route covers.
 */
function addressOfRoute(pattern: string, ids: Record<string, string>) {
  return pattern
    .split('/')
    .map((segment) => (segment.startsWith('$') ? ids[segment.slice(1)] : segment))
    .join('/');
}

/**
 * Whether this screen's own router holds the page at an address.
 *
 * A screen drawn inside the other app holds only its own pages, so what it
 * holds is what it may navigate to itself. Anything else belongs to a route of
 * the other app's and is handed back to it.
 *
 * The address is matched against the route tree rather than looked up among the
 * paths, because a page that names a record is held under the pattern it is
 * addressed by and no concrete address is ever one of those keys.
 *
 * A match is fuzzy: an address that merely starts with a page's own matches
 * that page. The matched route is written back out with the ids it was matched
 * on and compared, so only an address a page covers in full counts as its own.
 */
function isOwnPage(router: AnyRouter, address: string) {
  const pathname = address.split('?')[0] ?? '';
  const [, rawParams, matched] = router.getMatchedRoutes(pathname);

  if (matched === undefined) {
    return false;
  }

  return (
    withoutTrailingSlash(addressOfRoute(matched.fullPath, rawParams)) ===
    withoutTrailingSlash(pathname)
  );
}

/** What the open page declares about itself, which is the deepest route that declares anything. */
function openCrumb(matches: RouteMatch[], contextOf: (match: RouteMatch) => RouteCrumbContext) {
  const declared = matches
    .map((match) => match.staticData.breadcrumb?.(contextOf(match)))
    .filter((crumb): crumb is RouteBreadcrumb => crumb !== undefined);

  return declared.at(-1);
}

/**
 * The trail of pages above the one being read.
 *
 * The steps are not the open route's ancestors but the pages the reader came
 * through, which is what irene's own trail shows: it is built as they move and
 * recorded, and this app reads and writes that same record. A screen renders
 * this and nothing else, and it renders nothing where the open page declares no
 * step of its own.
 */
export function AkRouteBreadcrumbs() {
  const router = useRouter();
  const matches = useMatches();

  const contextOf = (match: RouteMatch): RouteCrumbContext => ({
    params: match.params as Record<string, string>,
    search: match.search as Record<string, unknown>,
    context: match.context,
    loaderData: match.loaderData,
    pathname: match.pathname,
  });

  const crumb = openCrumb(matches, contextOf);
  const of = crumb?.models?.join(',');

  const trail = useMemo(
    () => (crumb === undefined ? [] : trailFor(crumb)),

    // The open page is what the trail turns on: which page it is, and which record it is of.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [crumb?.route, crumb?.title, crumb?.to, of]
  );

  /*
    Recorded for the page the reader opens next, by this app and by the host alike: a
    trail is what they came through, so the next page has to be able to read it.
  */
  useEffect(() => {
    if (crumb !== undefined) {
      saveTrail(crumb.route, trail);
    }
  }, [crumb, trail]);

  if (trail.length === 0) {
    return null;
  }

  const items: AkBreadcrumb[] = trail.map((step) => {
    /*
      A step the host recorded names only its own route and the record it is of, since
      that is all its record carries; where this app draws that page, it reads those
      back into the address the step goes to.
    */
    const to = addressOfCrumb(step);

    return {
      title: step.title,

      /*
        A page this screen draws is opened in place, as its tabs are. A page belonging to
        another of the other app's routes is handed to it, so it transitions there itself
        and the document is not fetched again; standing alone, with no app around this
        one, the anchor is simply followed.
      */
      link:
        to &&
        (isOwnPage(router, to) ? (
          <AkRouterLink color="textSecondary" underline="hover" to={to} data-test-breadcrumb-link>
            {step.title}
          </AkRouterLink>
        ) : (
          <AkLink
            color="textSecondary"
            underline="hover"
            href={to}
            onClick={openThroughHost(to)}
            data-test-breadcrumb-link
          >
            {step.title}
          </AkLink>
        )),
    };
  });

  return <AkBreadcrumbs items={items} />;
}
