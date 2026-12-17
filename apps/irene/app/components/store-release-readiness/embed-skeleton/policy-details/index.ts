import Component from '@glimmer/component';

/** The sections a finding's page draws below its header: what it found, the policy and the explanation. */
const SKELETON_SECTIONS = [
  { id: 'violation', lines: ['92%'] },
  { id: 'policy-reference', lines: ['48%'] },
  { id: 'explanation', lines: ['100%', '88%', '64%'] },
];

/**
 * The frame one finding sits in while the React bundle is on its way.
 */
export default class StoreReleaseReadinessEmbedSkeletonPolicyDetailsComponent extends Component {
  get sections() {
    return SKELETON_SECTIONS;
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'StoreReleaseReadiness::EmbedSkeleton::PolicyDetails': typeof StoreReleaseReadinessEmbedSkeletonPolicyDetailsComponent;
  }
}
