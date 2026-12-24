/*
  The trail above the open page, kept the way the host keeps it.

  The trail is not read off the open page: it is built as the reader moves and
  recorded — where it last was, and the steps it took to get there — so that arriving
  somewhere from one page shows a different trail than arriving from another. The host
  app keeps that record under the same name and in the same shape, so both apps read and
  write one trail: a page the host transitioned to was already worked out by the host,
  and a page this app opened by itself — a tab of a screen it draws whole — is added to
  that record here.

  The rules are:

  - landing on a root page starts the trail again, with nothing above it;
  - a page beside the one the reader came from takes its place rather than following it,
    which is what a row of tabs does;
  - a page reached from the end of the trail is added to it, and one already in the trail
    cuts it back to where it is;
  - the same page of another record starts from its own declaration;
  - anything else is worked out again from the page's own declaration of what sits above
    it, up to the page that says the trail stops there.
*/

/** What the host records the trail under. Both apps read it. */
const TRAIL_RECORD = 'lastBreadcrumbsState';

/**
 * One step of the trail, as both apps record it.
 *
 * @interface TrailCrumb
 * @property {string} title - What the step is called.
 * @property {string} route - The host's name for the page, which is how a step is recognised.
 * @property {string} [to] - Where it goes, for a page this app draws.
 * @property {string[]} [models] - What the page is of, for one that shows a single record.
 * @property {string} [routeGroup] - Which part of the product it belongs to.
 * @property {boolean} [isRootCrumb] - Whether landing here starts the trail again.
 * @property {string[]} [siblingRoutes] - The pages beside it, which take its place rather than follow it.
 * @property {TrailCrumb} [parentCrumb] - The page above it, where the trail has to be worked out again.
 */
export interface TrailCrumb {
  title: string;
  route: string;
  to?: string;
  models?: string[];
  routeGroup?: string;
  isRootCrumb?: boolean;
  siblingRoutes?: string[];
  parentCrumb?: TrailCrumb;
}

/** The record itself: the page the trail was last worked out for, and the trail. */
interface TrailRecord {
  route: string;
  items: TrailCrumb[];
}

/*
  What the pages this app draws declare about themselves.

  The record the two apps share names each step by the host's name for the page and
  nothing else, so a step recorded by the host carries no address and no notion of what
  sits beside it. These declarations fill that in: a screen's pages register theirs, and
  a step is read back through them.
*/
let declarations: Array<(models: string[]) => TrailCrumb[]> = [];

/**
 * Registers what a screen's pages declare about themselves.
 *
 * Read when a trail is drawn rather than kept as values, so what a page is
 * called follows the locale. A recorded step names the record it was of, and
 * that is handed in, so a page that shows one record can say where that
 * record's page is.
 *
 * @param declaring - The pages' own declarations, for the record a step was of.
 */
export function registerCrumbs(declaring: (models: string[]) => TrailCrumb[]) {
  declarations = [...declarations, declaring];
}

/**
 * What the page under one of the host's route names declares about itself.
 *
 * @param route - The host's name for the page.
 * @param models - The record the step was of, for a page that shows one.
 * @returns Its declaration, or nothing where this app does not draw it.
 */
export function declaredCrumb(route: string, models: string[] = []): TrailCrumb | undefined {
  return declarations
    .flatMap((declaring) => declaring(models))
    .find((crumb) => isSameRoute(crumb.route, route));
}

/** The host names a page's own route and its index route alike, so one stands for the other. */
const withoutIndex = (route: string) => route.replace(/\.index$/, '');

/** Whether two of the host's route names stand for the same page. */
const isSameRoute = (one?: string, other?: string) =>
  one !== undefined && other !== undefined && withoutIndex(one) === withoutIndex(other);

/** Whether two steps are of the same record, which tells one account's page from another's. */
const isSameRecord = (one: TrailCrumb, other: TrailCrumb) =>
  (one.models ?? []).join(',') === (other.models ?? []).join(',');

/**
 * Whether two steps name different records. A step that names none, as one the
 * host recorded without models does, is not known to differ.
 */
const namesAnotherRecord = (one: TrailCrumb, other: TrailCrumb) =>
  Boolean(one.models?.length) && Boolean(other.models?.length) && !isSameRecord(one, other);

/** Whether either page counts the other as beside it. */
function areSiblings(crumb: TrailCrumb, cameFrom: string) {
  const named = crumb.siblingRoutes?.some((route) => isSameRoute(route, cameFrom));

  const namedBack = declaredCrumb(cameFrom)?.siblingRoutes?.some((route) =>
    isSameRoute(route, crumb.route)
  );

  return Boolean(named) || Boolean(namedBack);
}

/** The trail as last recorded, by whichever app worked it out. */
export function readTrail(): TrailRecord | undefined {
  try {
    const recorded = window.sessionStorage.getItem(TRAIL_RECORD);

    return recorded === null ? undefined : (JSON.parse(recorded) as TrailRecord);
  } catch {
    /* Nothing readable there is the same as nothing recorded: the trail is worked out again. */
    return undefined;
  }
}

/**
 * Records the trail and the page it was worked out for.
 *
 * @param route - The host's name for that page.
 * @param items - The trail, outermost step first.
 */
export function saveTrail(route: string, items: TrailCrumb[]) {
  try {
    window.sessionStorage.setItem(TRAIL_RECORD, JSON.stringify({ route, items }));
  } catch {
    /* A browser that keeps nothing simply works the trail out again on the next page. */
  }
}

/** The trail above a page, worked out from the page's own declaration of what sits above it. */
function trailFromDeclaration(crumb: TrailCrumb): TrailCrumb[] {
  const trail = [crumb];
  let above = crumb.parentCrumb;

  while (above !== undefined) {
    trail.unshift(above);

    above = above.parentCrumb;
  }

  return trail;
}

/**
 * The trail as it continues from the one recorded, where this page continues it.
 *
 * @param crumb - The open page's own step.
 * @param recorded - The trail as last recorded.
 * @returns The continued trail, or nothing where this page does not continue it.
 */
function trailContinuing(crumb: TrailCrumb, recorded: TrailRecord): TrailCrumb[] | undefined {
  const cameFrom = recorded.route;
  const last = recorded.items.at(-1);

  if (last === undefined) {
    return undefined;
  }

  /* A page beside the one left takes its place, which is what moving along a row of tabs does. */
  if (areSiblings(crumb, cameFrom)) {
    return [...recorded.items.slice(0, -1), crumb];
  }

  /* Only a step taken from the end of the trail continues it; anywhere else starts one. */
  const continuesIt =
    isSameRoute(last.route, cameFrom) ||
    Boolean(last.siblingRoutes?.some((route) => isSameRoute(route, cameFrom)));

  if (!continuesIt) {
    return undefined;
  }

  /* A page already in the trail is where the reader has gone back to, so it ends there. */
  const already = recorded.items.findIndex(
    (item) => isSameRoute(item.route, crumb.route) && isSameRecord(item, crumb)
  );

  return already > -1 ? recorded.items.slice(0, already + 1) : [...recorded.items, crumb];
}

/**
 * The trail above the open page.
 *
 * @param crumb - What the open page declares about itself.
 * @returns The trail, outermost step first.
 */
export function trailFor(crumb: TrailCrumb): TrailCrumb[] {
  /* A root page is the top of its part of the product: the trail starts again under it. */
  if (crumb.isRootCrumb) {
    return [];
  }

  const recorded = readTrail();

  if (recorded === undefined) {
    return trailFromDeclaration(crumb);
  }

  /*
    The host works the trail out whenever it transitions, so where it has already done so
    for this very page — which is every page it opened — that is the trail, and this app
    draws that one. The same page of another record, which a typed address opens, was not
    reached through that trail, so it is worked out again.
  */
  if (isSameRoute(recorded.route, crumb.route)) {
    const last = recorded.items.at(-1);

    const isOfAnotherRecord =
      last !== undefined && isSameRoute(last.route, crumb.route) && namesAnotherRecord(last, crumb);

    return isOfAnotherRecord ? trailFromDeclaration(crumb) : recorded.items;
  }

  return trailContinuing(crumb, recorded) ?? trailFromDeclaration(crumb);
}
