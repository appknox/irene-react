import Controller from '@ember/controller';
import type { ProjectSettingsModel } from 'irene/routes/authenticated/dashboard/project/settings/index';
import { service } from '@ember/service';

import type IntlService from 'ember-intl/services/intl';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';

export default class AuthenticatedDashboardProjectSettingsDastAutomationController extends Controller {
  @service declare intl: IntlService;

  declare model: ProjectSettingsModel;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    const parentCrumb: AkBreadcrumbsItemProps['parentCrumb'] = {
      title: this.intl.t('allProjects'),
      route: 'authenticated.dashboard.projects',
      routeGroup: 'project/files',
    };

    const crumb: AkBreadcrumbsItemProps = {
      title: this.intl.t('dastAutomation.title'),
      route: 'authenticated.dashboard.project.settings.dast-automation',
      models: [this.model?.projectId],

      siblingRoutes: [
        'authenticated.dashboard.project.settings.index',
        'authenticated.dashboard.project.settings.analysis',
      ],

      routeGroup: 'project/files',
    };

    return {
      ...crumb,
      parentCrumb,
      fallbackCrumbs: [parentCrumb, crumb],
    };
  }
}
