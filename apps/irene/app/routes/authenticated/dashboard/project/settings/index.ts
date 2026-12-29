import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';

/** What every settings tab is handed: the project it is of, by id alone. */
export interface ProjectSettingsModel {
  projectId: string;
}

export default class AuthenticatedDashboardProjectSettingsIndexRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  // The page is drawn by the React app, which reads the project itself.
  model(): ProjectSettingsModel {
    const { projectid } = this.paramsFor(
      'authenticated.dashboard.project'
    ) as ProjectRouteQueryParams;

    return { projectId: projectid };
  }
}
