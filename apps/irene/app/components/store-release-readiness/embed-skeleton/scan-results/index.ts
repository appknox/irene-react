import Component from '@glimmer/component';

/** The scan results card's outcomes: failed, with its blockers and warnings under it, then passed and untested. */
const OUTCOMES = [
  { breakdown: true },
  { breakdown: false },
  { breakdown: false },
];

/**
 * The frame one scan's results sit in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonScanResultsComponent extends Component {
  get outcomes() {
    return OUTCOMES;
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::ScanResults': typeof StoreReleaseReadinessEmbedSkeletonScanResultsComponent;
  }
}
