import Controller from '@ember/controller';
import { service } from '@ember/service';
import type IntlService from 'ember-intl/services/intl';

import type SbomFileModel from 'irene/models/sbom-file';
import type SbomProjectModel from 'irene/models/sbom-project';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';
import { SCAN_DETAILS_DEFAULT_VIEW } from 'irene/utils/sbom-scan-details-view';

export default class AuthenticatedDashboardSbomScanDetailsController extends Controller {
  @service declare intl: IntlService;

  declare model: {
    projectLastFileName: string;
    sbomProject: SbomProjectModel;
    sbomFile: SbomFileModel;
  };

  queryParams = [
    {
      component_limit: { type: 'number' as const },
    },
    {
      component_offset: { type: 'number' as const },
    },
    {
      component_query: { type: 'string' as const },
    },
    {
      is_dependency: { type: 'string' as const },
    },
    {
      component_type: { type: 'string' as const },
    },
    {
      view_type: { type: 'string' as const },
    },
    {
      is_ai_component: { type: 'string' as const },
    },
    {
      ai_artifact_class: { type: 'string' as const },
    },
    {
      ai_confidence: { type: 'string' as const },
    },
    {
      ordering: { type: 'string' as const },
    },
    {
      reachability: { type: 'string' as const },
    },
    {
      tab: { type: 'string' as const },
    },
  ];

  component_limit = SCAN_DETAILS_DEFAULT_VIEW.component_limit;
  component_offset = SCAN_DETAILS_DEFAULT_VIEW.component_offset;
  component_query = SCAN_DETAILS_DEFAULT_VIEW.component_query;
  is_dependency = SCAN_DETAILS_DEFAULT_VIEW.is_dependency;
  component_type = SCAN_DETAILS_DEFAULT_VIEW.component_type;
  view_type = SCAN_DETAILS_DEFAULT_VIEW.view_type;
  is_ai_component = SCAN_DETAILS_DEFAULT_VIEW.is_ai_component;
  ai_artifact_class = SCAN_DETAILS_DEFAULT_VIEW.ai_artifact_class;
  ai_confidence = SCAN_DETAILS_DEFAULT_VIEW.ai_confidence;
  ordering = SCAN_DETAILS_DEFAULT_VIEW.ordering;
  reachability = SCAN_DETAILS_DEFAULT_VIEW.reachability;
  tab = SCAN_DETAILS_DEFAULT_VIEW.tab;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    return {
      title: `${this.intl.t('sbomModule.allComponentsAndVulnerabilities')} (${this.model.projectLastFileName})`,
      route: 'authenticated.dashboard.sbom.scan-details',
      models: [this.model.sbomProject.id, this.model.sbomFile.id],
      routeGroup: 'sbom',

      parentCrumb: {
        title: this.intl.t('sbomModule.scaBreadcrumbTitle'),
        route: 'authenticated.dashboard.sbom.apps',
        routeGroup: 'sbom',
      },
    };
  }
}
