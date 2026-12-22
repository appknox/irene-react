import { service } from '@ember/service';
import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import type Store from 'ember-data/store';

// Kept for the Ember list components, which nothing renders now and Task 15 removes.
export interface SbomAppScanQueryParam {
  scan_limit: string;
  scan_offset: string;
  scan_query: string;
}

export interface SbomAppScanParam {
  sbom_project_id: string;
}

export default class AuthenticatedDashboardSbomAppScansRoute extends AkBreadcrumbsRoute {
  @service declare store: Store;

  // The page is read off the address by the React screen; the route only declares them so they stay in the URL.
  queryParams = {
    scan_limit: {},
    scan_offset: {},
  };

  // The controller's breadcrumb names the page by the app's last file, so the model is still loaded.
  async model(params: SbomAppScanParam) {
    const sbomProject = await this.store.findRecord(
      'sbom-project',
      params.sbom_project_id
    );

    const sbomPrj = await sbomProject.get('project');
    const projectLastFile = await sbomPrj.get('lastFile');

    return { sbomProject, projectLastFile };
  }
}
