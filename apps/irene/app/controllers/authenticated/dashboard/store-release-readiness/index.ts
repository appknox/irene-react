import Controller from '@ember/controller';
import { service } from '@ember/service';
import type IntlService from 'ember-intl/services/intl';

import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';

export default class AuthenticatedDashboardStoreReleaseReadinessIndexController extends Controller {
  @service declare intl: IntlService;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    return {
      title: this.intl.t('storeReleaseReadiness.title'),
      routeGroup: 'store-release-readiness',
      route: 'authenticated.dashboard.store-release-readiness.index',
      isRootCrumb: true,
      stopCrumbGeneration: true,
    };
  }
}
