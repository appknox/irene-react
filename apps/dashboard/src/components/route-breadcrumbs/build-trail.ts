import type { RouteCrumb } from '@/components/route-breadcrumbs/types';

/**
 * Whether the trail describes other records than this page does.
 *
 * A crumb's fallback names the pages above it for the record being opened, so
 * a step the trail and the fallback both name, under different titles, is left
 * from another record: opening one app's copy from another app's.
 */
function hasStaleStep(trail: RouteCrumb[], crumb: RouteCrumb): boolean {
  const fallback = crumb.fallback ?? [];

  return trail.some((step) => {
    const sameStep = fallback.find((wanted) => wanted.id === step.id);

    return sameStep !== undefined && sameStep.title !== step.title;
  });
}

/**
 * The trail a page shows, from the one the page before it showed.
 *
 * A root page starts afresh. A page the trail already holds, or one of its own
 * tabs, is stepped back to rather than appended, so moving between tabs keeps
 * the line the same length. A page under a crumb in the trail is appended to
 * it. Anything else, a trail naming other records included, has no trail to
 * grow and falls back to its own.
 *
 * @param trail - The trail as the page before this one left it.
 * @param crumb - The page being opened.
 * @returns The trail to show.
 */
export function buildTrail(trail: RouteCrumb[], crumb: RouteCrumb): RouteCrumb[] {
  const fallback = crumb.fallback ?? [crumb];

  if (crumb.isRoot) {
    return [crumb];
  }

  if (trail.length === 0 || trail[0]?.group !== crumb.group || hasStaleStep(trail, crumb)) {
    return fallback;
  }

  const stepped = trail.findIndex(
    (step) => step.id === crumb.id || crumb.siblingIds?.includes(step.id)
  );

  if (stepped >= 0) {
    return [...trail.slice(0, stepped), crumb];
  }

  const parent = crumb.parentId ? trail.findIndex((step) => step.id === crumb.parentId) : -1;

  if (parent >= 0) {
    return [...trail.slice(0, parent + 1), crumb];
  }

  return fallback;
}
