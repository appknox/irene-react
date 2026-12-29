import Route from '@ember/routing/route';

export interface ProjectRouteQueryParams {
  projectid: string;
}

/**
 * The project every page below this one is of.
 *
 * The record itself is read by the pages that draw from it rather than here,
 * so opening a page that does not need it is not held up by the read.
 */
export default class AuthenticatedDashboardProjectRoute extends Route {}
