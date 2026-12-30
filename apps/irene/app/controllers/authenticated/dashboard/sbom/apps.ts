import Controller from '@ember/controller';
import { service } from '@ember/service';
import type IntlService from 'ember-intl/services/intl';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';

export default class AuthenticatedDashboardSbomAppsController extends Controller {
  @service declare intl: IntlService;

  // The query params, which the route declares and Ember keeps here
  declare app_limit?: string;
  declare app_offset?: string;
  declare app_query?: string;
  declare app_platform?: string;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    return {
      title: this.intl.t('sbomModule.scaBreadcrumbTitle'),
      route: 'authenticated.dashboard.sbom.apps',
      routeGroup: 'sbom',
      isRootCrumb: true,
      stopCrumbGeneration: true,
    };
  }
}
