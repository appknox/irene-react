import { service } from '@ember/service';
import type Store from 'ember-data/store';
import type Transition from '@ember/routing/transition';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import { scanDetailsViewFromAddress } from 'irene/utils/sbom-scan-details-view';
import type AuthenticatedDashboardSbomScanDetailsController from 'irene/controllers/authenticated/dashboard/sbom/scan-details';

export interface SbomComponentQueryParam {
  component_limit: number;
  component_offset: number;
  component_query: string;
  view_type: 'tree' | 'list';
  component_type: number | null;
  is_dependency: string | null;
  is_ai_component: string | null;
  ai_artifact_class: string | null;
  ai_confidence: string | null;
  ordering: string | null;
  reachability: string | null;
  tab?: string | null;
}

export interface SbomScanDetailParam extends SbomComponentQueryParam {
  sbom_project_id: string;
  sbom_file_id: string;
}

export default class AuthenticatedDashboardSbomScanDetailsRoute extends AkBreadcrumbsRoute {
  @service declare store: Store;
  @service('browser/window') declare window: Window;

  queryParams = {
    component_limit: {
      refreshModel: false,
    },
    component_offset: {
      refreshModel: false,
    },
    component_query: {
      refreshModel: false,
    },
    view_type: {
      refreshModel: false,
    },
    component_type: {
      refreshModel: false,
    },
    is_dependency: {
      refreshModel: false,
    },
    is_ai_component: {
      refreshModel: false,
    },
    ai_artifact_class: {
      refreshModel: false,
    },
    ai_confidence: {
      refreshModel: false,
    },
    ordering: {
      refreshModel: false,
    },
    reachability: {
      refreshModel: false,
    },
    tab: {
      refreshModel: false,
    },
  };

  async model(params: SbomScanDetailParam) {
    const { sbom_project_id, sbom_file_id } = params;

    // The three records only need the route params: request them together, so a refused one
    // fails the route. The React screen reads them again for itself; only what the trail
    // needs is returned.
    const [sbomProject, sbomFile] = await Promise.all([
      this.store.findRecord('sbom-project', sbom_project_id),
      this.store.findRecord('sbom-file', sbom_file_id),
      this.store.queryRecord('sbom-scan-summary', {
        sbomProjectId: sbom_project_id,
        sbomFileId: sbom_file_id,
      }),
    ]);

    const sbomPrj = await sbomProject.get('project');
    const projectLastFile = sbomPrj.get('lastFile');
    const projectLastFileName = projectLastFile?.name;

    return { projectLastFileName, sbomProject, sbomFile };
  }

  /*
    The React screen changes the address without telling the controller, and component pages
    link back through the controller's values. While the address is still this scan's (irene
    writes the next one after leaving) the view in it is copied into the controller. After Back
    or Forward it is another page's, and the values irene set on entry stand.
  */
  resetController(
    controller: AuthenticatedDashboardSbomScanDetailsController,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    const { sbomProject, sbomFile } = controller.model;
    const { pathname, search } = this.window.location;
    const isThisScan =
      pathname.replace(/\/$/, '') ===
      `/dashboard/sbom/apps/${sbomProject.id}/scans/${sbomFile.id}`;

    if (isThisScan) {
      controller.setProperties(scanDetailsViewFromAddress(search));
    }
  }
}
