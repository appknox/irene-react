import type Controller from '@ember/controller';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { insightsVulnFromAddress } from 'irene/utils/sbom-insights-vuln';
import {
  inventoryViewFromAddress,
  inventoryViewOf,
} from 'irene/utils/sbom-inventory-view';
import {
  APPS_VIEW_PARAMS,
  APP_SCANS_VIEW_PARAMS,
  appScansViewFromAddress,
  appsViewFromAddress,
  heldView,
} from 'irene/utils/sbom-list-view';
import { scanDetailsQueryOf } from 'irene/utils/sbom-scan-details-view';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';
import type AppScansController from 'irene/controllers/authenticated/dashboard/sbom/app-scans';
import type AppsController from 'irene/controllers/authenticated/dashboard/sbom/apps';
import type InsightsController from 'irene/controllers/authenticated/dashboard/sbom/component-insights';
import type InventoryController from 'irene/controllers/authenticated/dashboard/sbom/component-inventory';
import type ScanDetailsController from 'irene/controllers/authenticated/dashboard/sbom/scan-details';

const APPS_ROUTE = 'authenticated.dashboard.sbom.apps';
const APP_SCANS_ROUTE = 'authenticated.dashboard.sbom.app-scans';
const SCAN_DETAILS_ROUTE = 'authenticated.dashboard.sbom.scan-details';
const INSIGHTS_ROUTE = 'authenticated.dashboard.sbom.component-insights';
const INVENTORY_ROUTE = 'authenticated.dashboard.sbom.component-inventory';

/**
 * A route whose page, trail included, is drawn by the React SBOM screen.
 *
 * The steps are recorded with their addresses, the scan's with the view the reader left it in, the
 * insights' with the vulnerability, the inventory's with the search, the apps list's with the
 * filters and past analyses' with the page, so that the trail returns there as irene's own link does.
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
  #rememberedQuery(
    step: Partial<AkBreadcrumbsItemProps>
  ): Record<string, unknown> {
    const { route, models = [], to } = step;

    if (route === APPS_ROUTE || route === APP_SCANS_ROUTE) {
      return this.#listQuery(step);
    }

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

  /* A recorded address is taken first, since a full load of the page keeps it and no controller's. */
  #listQuery({
    route,
    models = [],
    to,
  }: Partial<AkBreadcrumbsItemProps>): Record<string, unknown> {
    const recorded = to && new URL(to, 'https://irene').search;

    if (route === APPS_ROUTE) {
      return recorded
        ? appsViewFromAddress(recorded)
        : heldView(
            APPS_VIEW_PARAMS,
            this.controllerFor(route) as AppsController
          );
    }

    if (recorded) {
      return appScansViewFromAddress(recorded);
    }

    const pastAnalyses = this.controllerFor(
      APP_SCANS_ROUTE
    ) as AppScansController;

    return models.at(-1) === pastAnalyses.model?.sbomProject.id
      ? heldView(APP_SCANS_VIEW_PARAMS, pastAnalyses)
      : {};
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
