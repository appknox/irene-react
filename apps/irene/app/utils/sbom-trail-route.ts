import type Controller from '@ember/controller';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { insightsVulnFromAddress } from 'irene/utils/sbom-insights-vuln';
import {
  inventoryViewFromAddress,
  inventoryViewOf,
} from 'irene/utils/sbom-inventory-view';
import { scanDetailsQueryOf } from 'irene/utils/sbom-scan-details-view';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';
import type InsightsController from 'irene/controllers/authenticated/dashboard/sbom/component-insights';
import type InventoryController from 'irene/controllers/authenticated/dashboard/sbom/component-inventory';
import type ScanDetailsController from 'irene/controllers/authenticated/dashboard/sbom/scan-details';

const SCAN_DETAILS_ROUTE = 'authenticated.dashboard.sbom.scan-details';
const INSIGHTS_ROUTE = 'authenticated.dashboard.sbom.component-insights';
const INVENTORY_ROUTE = 'authenticated.dashboard.sbom.component-inventory';

/**
 * A route whose page, trail included, is drawn by the React SBOM screen.
 *
 * The steps are recorded with their addresses, the scan's with the view the reader left it in, the
 * insights' with the vulnerability and the inventory's with the search, so that the trail returns
 * there as irene's own link does.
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
    to,
  }: Partial<AkBreadcrumbsItemProps>): Record<string, unknown> {
    if (route === SCAN_DETAILS_ROUTE) {
      const scanDetails = this.controllerFor(route) as ScanDetailsController;
      const isSameScan = models.at(-1) === scanDetails.model?.sbomFile.id;

      return isSameScan ? scanDetailsQueryOf(scanDetails) : {};
    }

    if (route === INSIGHTS_ROUTE) {
      const vuln = to
        ? insightsVulnFromAddress(new URL(to, 'https://irene').search)
        : this.#vulnHeldFor(models);

      return vuln ? { vuln } : {};
    }

    if (route === INVENTORY_ROUTE) {
      return to
        ? inventoryViewFromAddress(new URL(to, 'https://irene').search)
        : inventoryViewOf(this.controllerFor(route) as InventoryController);
    }

    return {};
  }

  /* For a step with no address of its own, which React writes as its insights are left. */
  #vulnHeldFor(models: string[]): string | null {
    const { model, vuln } = this.controllerFor(
      INSIGHTS_ROUTE
    ) as InsightsController;

    const [componentId, parentId] = models.slice(-2);

    const isSameComponent =
      componentId === model?.sbomComponent.id &&
      parentId === model?.queryParams.sbom_component_parent_id;

    return isSameComponent ? vuln : null;
  }
}
