import Component from '@glimmer/component';

/** How many cards the placeholder stands at, which is what the React list draws while it reads. */
const SKELETON_CARDS = 6;

/** The count rows a card's summary draws: failed, its two breakdowns, passed and untested. */
const SUMMARY_ROWS = 5;

/**
 * The frame the Store Release Readiness list sits in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonListComponent extends Component {
  get cards() {
    return Array.from({ length: SKELETON_CARDS }, (_value, index) => index);
  }

  get summaryRows() {
    return Array.from({ length: SUMMARY_ROWS }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::List': typeof StoreReleaseReadinessEmbedSkeletonListComponent;
  }
}
