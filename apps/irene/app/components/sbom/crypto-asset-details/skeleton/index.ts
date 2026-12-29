import Component from '@glimmer/component';

/**
 * Holds the place of the page of one crypto asset while the React app and its data are on their
 * way, in the shape that page takes.
 */
export default class SbomCryptoAssetDetailsSkeletonComponent extends Component {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::CryptoAssetDetails::Skeleton': typeof SbomCryptoAssetDetailsSkeletonComponent;
  }
}
