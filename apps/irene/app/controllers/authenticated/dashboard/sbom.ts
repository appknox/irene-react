import Controller from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';

import type AnalyticsService from 'irene/services/analytics';

export default class AuthenticatedDashboardSbomController extends Controller {
  @service declare analytics: AnalyticsService;

  declare model: { isSbomEnabled: boolean };

  /** Called by the React upselling once the SBOM feature was asked for. */
  @action
  trackFeatureRequest() {
    this.analytics.track({
      name: 'FEATURE_REQUEST_EVENT',
      properties: { feature: 'sbom' },
    });
  }
}
