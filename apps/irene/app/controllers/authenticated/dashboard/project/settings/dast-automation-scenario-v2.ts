import Controller from '@ember/controller';
import { service } from '@ember/service';

import type IntlService from 'ember-intl/services/intl';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';
import type { ProjectSettingsScenarioModel } from 'irene/routes/authenticated/dashboard/project/settings/dast-automation-scenario-v2';

export default class AuthenticatedDashboardProjectSettingsDastAutomationScenarioV2Controller extends Controller {
  @service declare intl: IntlService;

  declare model: ProjectSettingsScenarioModel;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    const projectId = this.model?.projectId;

    const crumb: AkBreadcrumbsItemProps = {
      title: `${this.intl.t('dastAutomation.dastAutomationScenario')}`,
      models: [projectId, this.model?.scenarioId],
      routeGroup: 'project/files',

      route:
        'authenticated.dashboard.project.settings.dast-automation-scenario-v2',
    };

    const parentCrumb: AkBreadcrumbsItemProps['parentCrumb'] = {
      title: this.intl.t('settings'),
      route: 'authenticated.dashboard.project.settings.index',
      models: [projectId],
      multiPageAccess: true,
      routeGroup: 'project/files',
    };

    return {
      ...crumb,
      parentCrumb,

      fallbackCrumbs: [
        {
          title: this.intl.t('allProjects'),
          route: 'authenticated.dashboard.projects',
        },
        parentCrumb,
        crumb,
      ],
    };
  }
}
