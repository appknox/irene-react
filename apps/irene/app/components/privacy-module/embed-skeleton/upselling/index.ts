import Component from '@glimmer/component';

/** One line per feature the module is introduced by, at the width that feature reads at. */
const SKELETON_FEATURES = [
  { id: 'trackers', width: '72%' },
  { id: 'dangPerms', width: '46%' },
  { id: 'pii', width: '44%' },
  { id: 'geoLoc', width: '68%' },
];

/**
 * The frame what the privacy module is sits in while the React bundle is on its way.
 */
export default class PrivacyModuleEmbedSkeletonUpsellingComponent extends Component {
  get features() {
    return SKELETON_FEATURES;
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::EmbedSkeleton::Upselling': typeof PrivacyModuleEmbedSkeletonUpsellingComponent;
  }
}
