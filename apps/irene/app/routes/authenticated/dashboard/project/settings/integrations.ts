import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';
import type { ProjectSettingsModel } from 'irene/routes/authenticated/dashboard/project/settings/index';

export default class AuthenticatedDashboardProjectSettingsIntegrationsRoute extends ScrollToTop(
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
