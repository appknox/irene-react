import Component from '@glimmer/component';

/** How many findings the placeholder stands at, which is the smallest page offered. */
const SKELETON_ROWS = 6;

/** How wide each tab's name stands, in the order the screen draws them. */
const TAB_WIDTHS = ['70px', '150px', '120px', '40px'];

/**
 * The frame one app's privacy findings sit in while the React bundle is on its way.
 */
export default class PrivacyModuleEmbedSkeletonAppDetailsComponent extends Component {
  get rows() {
    return Array.from({ length: SKELETON_ROWS }, (_value, index) => index);
  }

  get tabs() {
    return TAB_WIDTHS.map((width) => ({ width }));
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'PrivacyModule::EmbedSkeleton::AppDetails': typeof PrivacyModuleEmbedSkeletonAppDetailsComponent;
  }
}
