import Component from '@glimmer/component';

/** How many cards the placeholder stands at, which is what the React list draws while it reads. */
const SKELETON_CARDS = 6;

/** The failed row, then the blockers and warnings indented under it. */
const FAILED_ROWS = [
  { indented: false },
  { indented: true },
  { indented: true },
];

/** The passed and untested rows, under the failed group's divider. */
const OUTCOME_ROWS = 2;

/**
 * The frame the Store Release Readiness list sits in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonListComponent extends Component {
  get cards() {
    return Array.from({ length: SKELETON_CARDS }, (_value, index) => index);
  }

  get failedRows() {
    return FAILED_ROWS;
  }

  get outcomeRows() {
    return Array.from({ length: OUTCOME_ROWS }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::List': typeof StoreReleaseReadinessEmbedSkeletonListComponent;
  }
}
