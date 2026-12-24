import Component from '@glimmer/component';

/** The term's start and end, and the licenses procured and remaining. */
const FIGURE_COUNT = 4;

/**
 * The frame the subscription page sits in while the React bundle is on its way.
 */
export default class SubscriptionEmbedSkeletonComponent extends Component {
  get figures() {
    return Array.from({ length: FIGURE_COUNT }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Subscription::EmbedSkeleton': typeof SubscriptionEmbedSkeletonComponent;
  }
}
