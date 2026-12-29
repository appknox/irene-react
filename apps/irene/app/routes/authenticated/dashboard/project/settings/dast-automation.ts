import { service } from '@ember/service';
import type RouterService from '@ember/routing/router-service';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type ConfigurationService from 'irene/services/configuration';
import type OrganizationService from 'irene/services/organization';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';
import type { ProjectSettingsModel } from 'irene/routes/authenticated/dashboard/project/settings/index';

export default class AuthenticatedDashboardProjectSettingsDastAutomationRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  @service declare router: RouterService;
  @service declare configuration: ConfigurationService;
  @service declare organization: OrganizationService;

  get orgIsAnEnterprise() {
    return this.configuration.serverData.enterprise;
  }

  get projectId() {
    const { projectid } = this.paramsFor(
      'authenticated.dashboard.project'
    ) as ProjectRouteQueryParams;

    return projectid;
  }

  beforeModel() {
    if (
      this.orgIsAnEnterprise ||
      this.organization.hideUpsellUIStatus.dynamicScanAutomation
    ) {
      this.router.transitionTo(
        'authenticated.dashboard.project.settings.index',
        this.projectId
      );
    }
  }

  // The page is drawn by the React app, which reads the project itself.
  model(): ProjectSettingsModel {
    return { projectId: this.projectId };
  }
}
