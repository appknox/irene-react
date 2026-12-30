import Controller from '@ember/controller';
import { service } from '@ember/service';
import type IntlService from 'ember-intl/services/intl';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';

export default class AuthenticatedDashboardSbomComponentInventoryController extends Controller {
  @service declare intl: IntlService;

  // The query params, which the route declares and Ember keeps here
  declare component_limit?: string;
  declare component_offset?: string;
  declare component_query?: string;
  declare component_type?: string;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    return {
      title: this.intl.t('sbomModule.allComponents'),
      route: 'authenticated.dashboard.sbom.component-inventory',
      routeGroup: 'sbom',

      parentCrumb: {
        title: this.intl.t('sbomModule.componentInventory.title'),
        route: 'authenticated.dashboard.sbom.apps',
        routeGroup: 'sbom',
      },
    };
  }
}
