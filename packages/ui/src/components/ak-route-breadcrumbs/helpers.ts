/*
  The trail is not read off the open route: it is built as the reader moves and kept in
  session storage, so the host and this app read and write one record.

  Rules, ported from the host's `ak-breadcrumbs` service:

  - a root crumb empties the trail;
  - a sibling route replaces the last step instead of following it;
  - a route reached from the last step is appended, and one already in the trail truncates
    it there;
  - otherwise the trail is rebuilt from the crumb's `parentCrumb` chain.
*/

/**
 * One crumb, in the shape both apps store.
 *
 * @interface AkTrailCrumb
 * @property {string} title - The crumb's label.
 * @property {string} route - The host's route name, which identifies the crumb.
 * @property {string} [to] - The path to link to, set only by this app's own declarations.
 * @property {string[]} [models] - The record ids the route is bound to.
 * @property {string} [routeGroup] - The product area the route belongs to.
 * @property {boolean} [isRootCrumb] - Whether landing here empties the trail.
 * @property {string[]} [siblingRoutes] - Routes that replace this crumb rather than follow it.
 * @property {AkTrailCrumb} [parentCrumb] - The crumb above, for rebuilding the trail.
 */
export interface AkTrailCrumb {
  title: string;
  route: string;
  to?: string;
  models?: string[];
  routeGroup?: string;
  isRootCrumb?: boolean;
  siblingRoutes?: string[];
  parentCrumb?: AkTrailCrumb;
}

// What is stored: the route the trail was built for, and the trail.
interface AkTrailRecord {
  route: string;
  items: AkTrailCrumb[];
}

// The session-storage key both apps read and write.
const TRAIL_RECORD = 'lastBreadcrumbsState';

/*
  A stored step carries only `route` and `models`, never `to` or `siblingRoutes`. These
  declarations supply both for the routes this app draws.
*/
let crumbDeclarations: Array<() => AkTrailCrumb[]> = [];

/*
  The host links a crumb with `LinkTo @route @models`, so a stored step holds no URL.
  A screen registers how to build one from its route name and models.
*/
let addressResolvers: Array<(route: string, models: string[]) => string | undefined> = [];

// The host uses `x` and `x.index` for the same page.
const withoutIndexSegment = (route: string) => route.replace(/\.index$/, '');

// Whether two crumbs carry the same `models`, which separates one record's page from another's.
const isSameRecord = (crumb: AkTrailCrumb, otherCrumb: AkTrailCrumb) =>
  (crumb.models ?? []).join(',') === (otherCrumb.models ?? []).join(',');

// Whether either crumb lists the other in `siblingRoutes`.
function isSiblingOfRoute(crumb: AkTrailCrumb, route: string) {
  const namesTheOther = crumb.siblingRoutes?.some((named) =>
    isSameRouteIgnoringIndex(named, route)
  );

  const isNamedByTheOther = crumbDeclaredFor(route)?.siblingRoutes?.some((named) =>
    isSameRouteIgnoringIndex(named, crumb.route)
  );

  return Boolean(namesTheOther) || Boolean(isNamedByTheOther);
}

// Builds the trail by walking the crumb's `parentCrumb` chain.
function buildTrailFromParentCrumbs(crumb: AkTrailCrumb): AkTrailCrumb[] {
  const trail = [crumb];
  let above = crumb.parentCrumb;

  while (above !== undefined) {
    trail.unshift(above);

    above = above.parentCrumb;
  }

  return trail;
}

/**
 * Extends the stored trail, where the open route follows on from it.
 *
 * @param crumb - The open route's crumb.
 * @param recorded - The stored trail.
 * @returns The extended trail, or undefined where the open route does not follow it.
 */
function continueTrailFrom(crumb: AkTrailCrumb, recorded: AkTrailRecord) {
  const cameFrom = recorded.route;
  const lastStep = recorded.items.at(-1);

  if (lastStep === undefined) {
    return undefined;
  }

  /*
    Going back to a route already in the trail truncates it there. The crumb is taken from
    the open route, not from storage, so a title stored before the page had loaded is not
    reused.
  */
  const stepAlreadyInTrail = recorded.items.findIndex(
    (item) => isSameRouteIgnoringIndex(item.route, crumb.route) && isSameRecord(item, crumb)
  );

  const trailCutBackToCrumb = () => [...recorded.items.slice(0, stepAlreadyInTrail), crumb];

  // A sibling route replaces the last crumb, which is how a tab strip behaves.
  if (isSiblingOfRoute(crumb, cameFrom)) {
    return stepAlreadyInTrail > -1
      ? trailCutBackToCrumb()
      : [...recorded.items.slice(0, -1), crumb];
  }

  // Only the last crumb's route extends the trail; anything else starts a new one.
  const continuesTheTrail =
    isSameRouteIgnoringIndex(lastStep.route, cameFrom) ||
    Boolean(lastStep.siblingRoutes?.some((route) => isSameRouteIgnoringIndex(route, cameFrom)));

  if (!continuesTheTrail) {
    return undefined;
  }

  return stepAlreadyInTrail > -1 ? trailCutBackToCrumb() : [...recorded.items, crumb];
}

/**
 * Whether two host route names resolve to the same page.
 *
 * @param routeName - A host route name.
 * @param otherRouteName - The host route name to compare it against.
 * @returns Whether they are equal once a trailing `.index` is stripped from each.
 */
export function isSameRouteIgnoringIndex(routeName?: string, otherRouteName?: string) {
  return (
    routeName !== undefined &&
    otherRouteName !== undefined &&
    withoutIndexSegment(routeName) === withoutIndexSegment(otherRouteName)
  );
}

/**
 * Registers one screen's crumb declaration.
 *
 * Called on each render rather than stored as values, so titles follow the locale.
 *
 * @param declareCrumbs - Returns the crumbs for that screen's pages.
 */
export function registerCrumbDeclaration(declareCrumbs: () => AkTrailCrumb[]) {
  crumbDeclarations = [...crumbDeclarations, declareCrumbs];
}

/**
 * Finds the crumb declared for a host route name.
 *
 * @param route - The host's route name.
 * @returns Its crumb, or undefined where this app does not draw that page.
 */
export function crumbDeclaredFor(route: string) {
  return crumbDeclarations
    .flatMap((declareCrumbs) => declareCrumbs())
    .find((crumb) => isSameRouteIgnoringIndex(crumb.route, route));
}

/**
 * Registers a screen's route-name-to-path resolver.
 *
 * @param resolveAddress - Builds a path from a host route name and a step's models.
 */
export function registerCrumbAddressResolver(
  resolveAddress: (route: string, models: string[]) => string | undefined
) {
  addressResolvers = [...addressResolvers, resolveAddress];
}

/**
 * The path a crumb links to.
 *
 * @param crumb - A crumb this app declared, or one read back from storage.
 * @returns Its path, or undefined where no screen draws that route.
 */
export function addressOfCrumb(crumb: AkTrailCrumb): string | undefined {
  if (crumb.to !== undefined) {
    return crumb.to;
  }

  for (const resolveAddress of addressResolvers) {
    const address = resolveAddress(crumb.route, crumb.models ?? []);

    if (address !== undefined) {
      return address;
    }
  }

  return crumbDeclaredFor(crumb.route)?.to;
}

/**
 * Reads the stored trail, written by either app.
 *
 * @returns The stored record, or undefined where storage holds nothing readable.
 */
export function readTrail(): AkTrailRecord | undefined {
  try {
    const storedTrail = window.sessionStorage.getItem(TRAIL_RECORD);

    return storedTrail === null ? undefined : (JSON.parse(storedTrail) as AkTrailRecord);
  } catch {
    // Unparseable storage counts as empty, so the trail is rebuilt.
    return undefined;
  }
}

/**
 * Stores the trail against the route it was built for.
 *
 * @param route - The host's route name for the open page.
 * @param items - The trail, outermost crumb first.
 */
export function saveTrail(route: string, items: AkTrailCrumb[]) {
  try {
    window.sessionStorage.setItem(TRAIL_RECORD, JSON.stringify({ route, items }));
  } catch {
    // Storage may be unavailable or full; the next page rebuilds the trail instead.
  }
}

/**
 * The trail for the open page.
 *
 * @param crumb - The open route's crumb.
 * @returns The trail, outermost crumb first.
 */
export function trailFor(crumb: AkTrailCrumb): AkTrailCrumb[] {
  // A root crumb heads its product area, so nothing sits above it.
  if (crumb.isRootCrumb) {
    return [];
  }

  const recorded = readTrail();

  if (recorded === undefined) {
    return buildTrailFromParentCrumbs(crumb);
  }

  /*
    The host rebuilds the trail on every transition, so a trail already stored against this
    route is the one the host would draw.
  */
  if (isSameRouteIgnoringIndex(recorded.route, crumb.route)) {
    return recorded.items;
  }

  return continueTrailFrom(crumb, recorded) ?? buildTrailFromParentCrumbs(crumb);
}
