import Component from '@glimmer/component';

/** How many rows the placeholder stands at, which is the smallest page a list offers. */
const SKELETON_ROWS = 10;

/**
 * The frame an SBOM list sits in while the React bundle is on its way.
 */
export default class SbomEmbedSkeletonListComponent extends Component {
  get rows() {
    return Array.from({ length: SKELETON_ROWS }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::EmbedSkeleton::List': typeof SbomEmbedSkeletonListComponent;
  }
}
