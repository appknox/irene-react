import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';

export interface SbomAppQueryParam {
  app_limit: string;
  app_offset: string;
  app_query: string;
  app_platform: string;
}

export default class AuthenticatedDashboardSbomAppsRoute extends AkBreadcrumbsRoute {
  queryParams = {
    app_limit: {},
    app_offset: {},
    app_query: {},
    app_platform: {},
  };
}
