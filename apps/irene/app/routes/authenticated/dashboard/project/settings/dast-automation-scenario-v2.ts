import { service } from '@ember/service';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import type MeService from 'irene/services/me';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';
import type OrganizationService from 'irene/services/organization';
import type RouterService from '@ember/routing/router-service';

export interface ProjectSettingsDastAutomationScenarioV2QueryParams {
  scenario_id: string;
}

/** What the scenario crumb is built from: the project and the scenario it names. */
export interface ProjectSettingsScenarioModel {
  projectId: string;
  scenarioId: string;
}

export default class AuthenticatedDashboardProjectSettingsDastAutomationScenarioV2Route extends AkBreadcrumbsRoute {
  @service declare me: MeService;
  @service declare organization: OrganizationService;
  @service declare router: RouterService;

  get isSuperUser() {
    return this.me.org?.has_security_permission;
  }

  get isAiDastEnabled() {
    return this.organization.selected?.aiFeatures?.ai_dast;
  }

  beforeModel() {
    // Accessible when AI DAST is enabled, or as a super-user sneak-peek while
    // it is disabled. Otherwise fall back to the DAST automation settings.
    if (!this.isAiDastEnabled && !this.isSuperUser) {
      this.router.transitionTo(
        'authenticated.dashboard.project.settings.dast-automation'
      );
    }
  }

  // The page is drawn by the React app, which reads the scenario itself.
  model({
    scenario_id,
  }: ProjectSettingsDastAutomationScenarioV2QueryParams): ProjectSettingsScenarioModel {
    const { projectid } = this.paramsFor(
      'authenticated.dashboard.project'
    ) as ProjectRouteQueryParams;

    return { projectId: projectid, scenarioId: scenario_id };
  }
}
