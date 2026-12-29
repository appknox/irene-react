import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import type RouterService from '@ember/routing/router-service';

import type SbomFileModel from 'irene/models/sbom-file';
import type SbomProjectModel from 'irene/models/sbom-project';

/** The tabs of the page, as its React screen names them. */
type CryptoAssetTab = 'overview' | 'quantum';

export interface SbomCryptoAssetDetailsSignature {
  Element: HTMLDivElement;
  Args: {
    sbomProject: SbomProjectModel;
    sbomFile: SbomFileModel;
    cryptoAssetId: string;
    /** The `tab` param, null on the first tab. */
    tab?: string | null;
  };
}

/** The page of one asset of a CBOM. React draws it, and this keeps which tab is open in the URL. */
export default class SbomCryptoAssetDetailsComponent extends Component<SbomCryptoAssetDetailsSignature> {
  @service declare router: RouterService;

  get props() {
    const { sbomProject, sbomFile, cryptoAssetId, tab } = this.args;

    return {
      sbFileId: sbomFile.id,
      assetId: cryptoAssetId,
      packageName: sbomProject.project.get('packageName') ?? '',
      tab: tab ?? 'overview',
      onTabChange: this.putTabInUrl,

      listAddress: this.router.urlFor(
        'authenticated.dashboard.sbom.scan-details',
        sbomProject.id,
        sbomFile.id,
        { queryParams: { bom: 'cbom' } }
      ),
    };
  }

  /** Replaces the history entry, so that Back returns to the list from either tab. */
  @action
  putTabInUrl(tab: CryptoAssetTab) {
    this.router.replaceWith(this.router.currentRouteName ?? '', {
      queryParams: { tab: tab === 'overview' ? null : tab },
    });
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::CryptoAssetDetails': typeof SbomCryptoAssetDetailsComponent;
  }
}
