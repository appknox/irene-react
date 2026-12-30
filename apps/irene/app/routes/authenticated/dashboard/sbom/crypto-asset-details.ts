import { service } from '@ember/service';
import type Controller from '@ember/controller';
import type RouterService from '@ember/routing/router-service';
import type Transition from '@ember/routing/transition';
import type Store from 'ember-data/store';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type AkBreadcrumbsService from 'irene/services/ak-breadcrumbs';
import type OrganizationService from 'irene/services/organization';

export interface SbomCryptoAssetDetailsParams {
  sbom_project_id: string;
  sbom_file_id: string;
  crypto_asset_id: string;
}

const SCAN_ROUTE = 'authenticated.dashboard.sbom.scan-details';

export default class AuthenticatedDashboardSbomCryptoAssetDetailsRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  @service declare store: Store;
  @service declare router: RouterService;
  @service declare organization: OrganizationService;
  @service('ak-breadcrumbs') declare bCS: AkBreadcrumbsService;

  /** Without the feature there is no CBOM to read, so the link leads to what the scan does have. */
  beforeModel() {
    if (this.organization.selected?.features?.cbom) {
      return;
    }

    const { sbom_project_id, sbom_file_id } = this.paramsFor(
      this.routeName
    ) as SbomCryptoAssetDetailsParams;

    this.router.replaceWith(SCAN_ROUTE, sbom_project_id, sbom_file_id);
  }

  /** The asset itself is left to the React screen, which reads it and says so where it cannot. */
  async model(params: SbomCryptoAssetDetailsParams) {
    const sbomFile = await this.store.findRecord(
      'sbom-file',
      params.sbom_file_id
    );

    const sbomProject = await sbomFile.get('sbProject');
    const project = await sbomProject.get('project');

    return {
      sbomProject,
      sbomFile,
      cryptoAssetId: params.crypto_asset_id,
      projectLastFileName: project.get('lastFile')?.name,
    };
  }

  /**
   * Has the trail lead to the CBOM tab of the scan.
   *
   * Only what is shown changes. The stored trail serves the pages after this one too, and they
   * may be opened from another tab.
   */
  setupController(
    controller: Controller,
    model: unknown,
    transition: Transition
  ) {
    super.setupController(controller, model, transition);

    this.bCS.breadcrumbItems = this.bCS.breadcrumbItems.map((crumb) =>
      crumb.route === SCAN_ROUTE ? { ...crumb, query: { bom: 'cbom' } } : crumb
    );
  }
}
