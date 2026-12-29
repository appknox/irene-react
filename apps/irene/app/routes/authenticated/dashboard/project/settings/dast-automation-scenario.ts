import { inject as service } from '@ember/service';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import type OrganizationService from 'irene/services/organization';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';
import type RouterService from '@ember/routing/router-service';
import type MeService from 'irene/services/me';
import type { ProjectSettingsScenarioModel } from 'irene/routes/authenticated/dashboard/project/settings/dast-automation-scenario-v2';

export interface ProjectSettingsDastAutomationQueryParams {
  scenario_id: string;
}

export default class AuthenticatedDashboardProjectSettingsDastAutomationRoute extends AkBreadcrumbsRoute {
  @service declare organization: OrganizationService;
  @service declare router: RouterService;
  @service declare me: MeService;

  get isAiDastEnabled() {
    return this.organization.selected?.aiFeatures?.ai_dast;
  }

  get isSuperUser() {
    return this.me.org?.has_security_permission;
  }

  beforeModel() {
    // V1 scan parameter groups are hidden once AI DAST is enabled — the V2
    // scenario flow replaces them.
    if (!this.isSuperUser && this.isAiDastEnabled) {
      this.router.transitionTo(
        'authenticated.dashboard.project.settings.dast-automation'
      );
    }
  }

  // The page is drawn by the React app, which reads the scenario itself.
  model(
    params: ProjectSettingsDastAutomationQueryParams
  ): ProjectSettingsScenarioModel {
    const { projectid } = this.paramsFor(
      'authenticated.dashboard.project'
    ) as ProjectRouteQueryParams;

    return { projectId: projectid, scenarioId: params.scenario_id };
  }
}
