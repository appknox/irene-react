import Component from '@glimmer/component';

/** One line per feature Store Release Readiness is introduced by, at the width that feature reads at. */
const SKELETON_FEATURES = [
  { id: '1', width: '64%' },
  { id: '2', width: '58%' },
  { id: '3', width: '70%' },
];

/**
 * The frame what Store Release Readiness is sits in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonUpsellingComponent extends Component {
  get features() {
    return SKELETON_FEATURES;
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::Upselling': typeof StoreReleaseReadinessEmbedSkeletonUpsellingComponent;
  }
}
