import Component from '@glimmer/component';

/**
 * The frame one scan's results sit in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonScanResultsComponent extends Component {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::ScanResults': typeof StoreReleaseReadinessEmbedSkeletonScanResultsComponent;
  }
}
