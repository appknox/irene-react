import { useMatches, useRouter, type AnyRouter } from '@tanstack/react-router';

import { useEffect, useMemo } from 'react';

import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { AkLink } from '@irene/ui/ak-link';
import { AkRouterLink } from '@irene/ui/ak-router-link';

import { openThroughHost } from '@/embed/host-navigation';
import type { RouterPageTitleContext } from '@/router';

import { declaredCrumb, saveTrail, trailFor, type TrailCrumb } from './breadcrumbs-trail';

/**
 * Where one page sits, as its route declares it.
 *
 * A route declares what the page is called, the host's name for it, and the
 * page above it — spelled out rather than looked up, since that page may be one
 * the host draws itself. irene's controllers declare the same thing, and the
 * trail is built from them the same way: see `./breadcrumbs-trail`.
 */
export type RouteBreadcrumb = TrailCrumb;

/** One of the matches the open page is made of. */
type RouteMatch = ReturnType<typeof useMatches>[number];

/**
 * Whether this screen's own router holds the page at an address.
 *
 * A screen drawn inside the other app holds only its own pages, so what it
 * holds is what it may navigate to itself. Anything else belongs to a route of
 * the other app's and is handed back to it.
 */
const isOwnPage = (router: AnyRouter, address: string) =>
  Object.hasOwn(router.routesByPath, address.split('?')[0]);

/** What the open page declares about itself, which is the deepest route that declares anything. */
function openCrumb(matches: RouteMatch[], contextOf: (match: RouteMatch) => RouterPageTitleContext) {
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
export function Breadcrumbs() {
  const router = useRouter();
  const matches = useMatches();

  const contextOf = (match: RouteMatch): RouterPageTitleContext => ({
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

    /* The open page is what the trail turns on: which page it is, and which record it is of. */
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
      A step the host recorded names only its own route, since that is all its record
      carries; where this app draws that page, its declaration says where the step goes.
    */
    const to = step.to ?? declaredCrumb(step.route)?.to;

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
