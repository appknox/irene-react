import type { LinkProps } from '@tanstack/react-router';

/**
 * One step of a trail: what a page is called, and how to get back to it.
 *
 * `group` names the trail it belongs to. A page in another group starts its own
 * trail, which is how leaving StoreKnox's fake apps for its inventory drops the
 * fake-app crumbs instead of growing an ever longer line.
 */
export interface RouteCrumb {
  /** Identifies the route this crumb stands for, as the route tree names it. */
  id: string;
  title: string;
  group: string;

  /** Where clicking it goes; the last crumb is the page itself and needs none. */
  link?: LinkProps;

  /** A page the trail starts at, which clears whatever came before it. */
  isRoot?: boolean;

  /** The crumb this page sits under, appended to when the trail holds it. */
  parentId?: string;

  /** Routes this page replaces in the trail rather than sits under, such as its own tabs. */
  siblingIds?: string[];

  /** The trail to show when there is none to grow: a deep link, or a reload. */
  fallback?: RouteCrumb[];
}
