import type Controller from '@ember/controller';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { scanDetailsQueryOf } from 'irene/utils/sbom-scan-details-view';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';
import type InsightsController from 'irene/controllers/authenticated/dashboard/sbom/component-insights';
import type ScanDetailsController from 'irene/controllers/authenticated/dashboard/sbom/scan-details';

const SCAN_DETAILS_ROUTE = 'authenticated.dashboard.sbom.scan-details';
const INSIGHTS_ROUTE = 'authenticated.dashboard.sbom.component-insights';

/**
 * A route whose page, trail included, is drawn by the React SBOM screen below a scan's step.
 *
 * The steps are recorded with their addresses, the scan's with the view the reader left it in and
 * the insights' with the vulnerability, so that the trail returns there as irene's own link does.
 * They are written on every entry, or an address recorded by an earlier page would outlive the view.
 */
export default class SbomTrailRoute extends AkBreadcrumbsRoute {
  setupController(
    controller: Controller,
    model: unknown,
    transition: Transition
  ) {
    super.setupController(controller, model, transition);

    this.bCS.recordStepAddresses(this.routeName, (step) =>
      this.#rememberedQuery(step)
    );
  }

  /* Each controller holds what its page was last opened with, which may be another record's. */
  #rememberedQuery({
    route,
    models = [],
  }: Partial<AkBreadcrumbsItemProps>): Record<string, unknown> {
    if (route === SCAN_DETAILS_ROUTE) {
      const scanDetails = this.controllerFor(route) as ScanDetailsController;
      const isSameScan = models.at(-1) === scanDetails.model?.sbomFile.id;

      return isSameScan ? scanDetailsQueryOf(scanDetails) : {};
    }

    if (route === INSIGHTS_ROUTE) {
      const { model, vuln } = this.controllerFor(route) as InsightsController;
      const [componentId, parentId] = models.slice(-2);

      const isSameComponent =
        componentId === model?.sbomComponent.id &&
        parentId === model?.queryParams.sbom_component_parent_id;

      return isSameComponent && vuln ? { vuln } : {};
    }

    return {};
  }
}
