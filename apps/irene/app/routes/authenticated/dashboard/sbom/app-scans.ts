import { service } from '@ember/service';
import type Store from 'ember-data/store';
import type Transition from '@ember/routing/transition';

import {
  appScansAddress,
  appScansViewFromAddress,
  takeSearchLeftAt,
} from 'irene/utils/sbom-list-view';

import SbomTrailRoute from 'irene/utils/sbom-trail-route';
import type AppScansController from 'irene/controllers/authenticated/dashboard/sbom/app-scans';

// Kept for the Ember list components, which nothing renders now and a later cleanup removes.
export interface SbomAppScanQueryParam {
  scan_limit: string;
  scan_offset: string;
  scan_query: string;
}

export interface SbomAppScanParam {
  sbom_project_id: string;
}

export default class AuthenticatedDashboardSbomAppScansRoute extends SbomTrailRoute {
  @service declare store: Store;
  @service('browser/window') declare window: Window;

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

  /*
    React changes the page without telling the controller, and the trail's step opens what the
    controller holds, so it is copied from where the page is left. Read for the app being left
    alone, since each app keeps a page of its own.
  */
  resetController(
    controller: AppScansController,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    const left = takeSearchLeftAt(
      this.window,
      appScansAddress(controller.model.sbomProject.id)
    );

    if (left !== undefined) {
      controller.setProperties(appScansViewFromAddress(left));
    }
  }
}
