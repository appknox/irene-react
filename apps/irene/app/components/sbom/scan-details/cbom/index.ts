import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { runTask } from 'ember-lifeline';
import type RouterService from '@ember/routing/router-service';

import { cbomListParams } from 'irene/utils/cbom-list-params';
import type { CbomListRequest } from 'irene/utils/cbom-list-params';
import type SbomFileModel from 'irene/models/sbom-file';
import type SbomProjectModel from 'irene/models/sbom-project';

export interface SbomScanDetailsCbomSignature {
  Element: HTMLDivElement;
  Args: {
    sbomProject: SbomProjectModel;
    sbomFile: SbomFileModel;
    /** The page and the filters the URL has. */
    request?: CbomListRequest;
  };
}

/** The CBOM tab. React draws the list, and this keeps the page and the filters of it in the URL. */
export default class SbomScanDetailsCbomComponent extends Component<SbomScanDetailsCbomSignature> {
  @service declare router: RouterService;

  get props() {
    return {
      sbFileId: this.args.sbomFile.id,
      request: { ...this.args.request },
      onRequestChange: this.putRequestInUrl,
      assetAddress: this.assetAddress,
    };
  }

  /** Replaces the history entry, so that Back leaves the list rather than undoing one filter at a time. */
  @action
  putRequestInUrl(request: CbomListRequest) {
    runTask(this, () =>
      this.router.replaceWith(this.router.currentRouteName ?? '', {
        queryParams: cbomListParams(request),
      })
    );
  }

  @action
  assetAddress(assetId: number | string) {
    return this.router.urlFor(
      'authenticated.dashboard.sbom.crypto-asset-details',
      this.args.sbomProject.id,
      this.args.sbomFile.id,
      String(assetId)
    );
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::ScanDetails::Cbom': typeof SbomScanDetailsCbomComponent;
  }
}
