import Component from '@glimmer/component';

/** How many rows the placeholder stands at, which is the smallest page the list offers. */
const SKELETON_ROWS = 10;

/**
 * The frame the privacy app list sits in while the React bundle is on its way.
 */
export default class PrivacyModuleEmbedSkeletonAppListComponent extends Component {
  get rows() {
    return Array.from({ length: SKELETON_ROWS }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::EmbedSkeleton::AppList': typeof PrivacyModuleEmbedSkeletonAppListComponent;
  }
}
