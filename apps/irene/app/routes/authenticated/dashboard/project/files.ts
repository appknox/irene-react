import { inject as service } from '@ember/service';
import type Store from 'ember-data/store';

import AkBreadcrumbsRoute from 'irene/utils/ak-breadcrumbs-route';
import type ProjectModel from 'irene/models/project';
import { ScrollToTop } from 'irene/utils/scroll-to-top';
import type { ProjectRouteQueryParams } from 'irene/routes/authenticated/dashboard/project';

export interface ProjectFilesQueryParams {
  files_limit: string;
  files_offset: string;
}

export interface ProjectFilesModel {
  project: ProjectModel;
  queryParams: {
    files_limit: string;
    files_offset: string;
  };
}

export default class AuthenticatedDashboardProjectFilesRoute extends ScrollToTop(
  AkBreadcrumbsRoute
) {
  queryParams = {
    files_limit: {
      refreshModel: true,
    },
    files_offset: {
      refreshModel: true,
    },
  };

  @service declare store: Store;

  async model(
    params: Partial<ProjectFilesQueryParams>
  ): Promise<ProjectFilesModel> {
    const { files_limit = '10', files_offset = '0' } = params;

    const { projectid } = this.paramsFor(
      'authenticated.dashboard.project'
    ) as ProjectRouteQueryParams;

    const project = (await this.store.findRecord(
      'project',
      projectid
    )) as ProjectModel;

    return { project, queryParams: { files_limit, files_offset } };
  }
}
