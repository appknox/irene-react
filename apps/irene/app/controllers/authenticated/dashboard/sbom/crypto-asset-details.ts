import Controller from '@ember/controller';
import { service } from '@ember/service';
import type IntlService from 'ember-intl/services/intl';

import type SbomFileModel from 'irene/models/sbom-file';
import type SbomProjectModel from 'irene/models/sbom-project';
import type { AkBreadcrumbsItemProps } from 'irene/services/ak-breadcrumbs';

export default class AuthenticatedDashboardSbomCryptoAssetDetailsController extends Controller {
  @service declare intl: IntlService;

  declare model: {
    sbomProject: SbomProjectModel;
    sbomFile: SbomFileModel;
    cryptoAssetId: string;
    projectLastFileName?: string;
  };

  queryParams = [{ tab: { type: 'string' as const } }];

  tab = null;

  get breadcrumbs(): AkBreadcrumbsItemProps {
    const { sbomProject, sbomFile, cryptoAssetId, projectLastFileName } =
      this.model;

    const crumb: AkBreadcrumbsItemProps = {
      title: this.intl.t('sbomModule.cryptoAssetDetails'),
      route: 'authenticated.dashboard.sbom.crypto-asset-details',
      models: [sbomProject.id, sbomFile.id, cryptoAssetId],
      routeGroup: 'sbom',
    };

    const parentCrumb: AkBreadcrumbsItemProps['parentCrumb'] = {
      title: `${this.intl.t('sbomModule.allComponentsAndVulnerabilities')} (${projectLastFileName})`,
      route: 'authenticated.dashboard.sbom.scan-details',
      models: [sbomProject.id, sbomFile.id],
      routeGroup: 'sbom',
    };

    return {
      ...crumb,
      parentCrumb,
      fallbackCrumbs: [
        {
          title: this.intl.t('sbomModule.scaBreadcrumbTitle'),
          route: 'authenticated.dashboard.sbom.apps',
          isRootCrumb: true,
          stopCrumbGeneration: true,
        },
        parentCrumb,
        crumb,
      ],
    };
  }
}
