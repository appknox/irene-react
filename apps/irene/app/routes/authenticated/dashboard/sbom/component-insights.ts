import { service } from '@ember/service';
import type Store from 'ember-data/store';
import type Transition from '@ember/routing/transition';

import type SbomComponentModel from 'irene/models/sbom-component';
import type SbomProjectModel from 'irene/models/sbom-project';
import type SbomFileModel from 'irene/models/sbom-file';
import type FileModel from 'irene/models/file';
import type InsightsController from 'irene/controllers/authenticated/dashboard/sbom/component-insights';
import { insightsVulnFromAddress } from 'irene/utils/sbom-insights-vuln';
import SbomTrailRoute from 'irene/utils/sbom-trail-route';
import { ScrollToTop } from 'irene/utils/scroll-to-top';

export interface ComponentInsightsParams {
  sbom_project_id: string;
  sbom_file_id: string;
  sbom_component_id: string;
  sbom_component_parent_id: string;
}

export interface ComponentInsightsModel {
  sbomComponent: SbomComponentModel;
  sbomProject: SbomProjectModel;
  sbomFile: SbomFileModel;
  projectLastFile: FileModel;
  queryParams: ComponentInsightsParams;
}

export default class AuthenticatedSbomComponentInsightsRoute extends ScrollToTop(
  SbomTrailRoute
) {
  @service declare store: Store;
  @service('browser/window') declare window: Window;

  queryParams = {
    vuln: {
      refreshModel: false,
    },
  };

  // The trail's step names the project, the scan and the app's last file; the template is keyed by
  // the params. React reads the records again for itself.
  async model(params: ComponentInsightsParams) {
    const {
      sbom_project_id,
      sbom_file_id,
      sbom_component_id,
      sbom_component_parent_id,
    } = params;

    const sbomComponent = await this.store.queryRecord('sbom-component', {
      sbomFileId: sbom_file_id,
      sbomComponentId: sbom_component_id,
    });

    const sbFileId = sbomComponent.sbFile?.get('id') as string;
    const sbomFile = await this.store.findRecord('sbom-file', sbFileId);
    const sbomProject = await sbomFile?.get('sbProject');
    const sbomPrj = await sbomProject.get('project');
    const projectLastFile = await sbomPrj.get('lastFile');

    return {
      sbomComponent,
      sbomProject,
      sbomFile,
      projectLastFile,
      queryParams: {
        sbom_project_id,
        sbom_file_id,
        sbom_component_id,
        sbom_component_parent_id,
      },
    };
  }

  /*
    React changes the vulnerability without telling the controller, and the trail's step returns to
    the controller's. While the address is still this page's (irene writes the next one after
    leaving) it is copied from there. After Back or Forward it is another page's: the controller
    keeps what irene set on entry, and React leaves the vulnerability in the recorded step instead,
    which `SbomTrailRoute` reads first.
  */
  resetController(
    controller: InsightsController,
    isExiting: boolean,
    transition: Transition
  ) {
    super.resetController(controller, isExiting, transition);

    const {
      sbom_project_id,
      sbom_file_id,
      sbom_component_id,
      sbom_component_parent_id,
    } = controller.model.queryParams;

    const { pathname, search } = this.window.location;

    const isThisPage =
      pathname.replace(/\/$/, '') ===
      `/dashboard/sbom/apps/${sbom_project_id}/scans/${sbom_file_id}/components/${sbom_component_id}/${sbom_component_parent_id}/insights`;

    if (isThisPage) {
      controller.set('vuln', insightsVulnFromAddress(search));
    }
  }
}
