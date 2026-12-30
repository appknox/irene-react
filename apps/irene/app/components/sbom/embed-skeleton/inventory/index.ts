import Component from '@glimmer/component';

/**
 * The frame the component inventory sits in while the React bundle is on its way.
 */
export default class SbomEmbedSkeletonInventoryComponent extends Component {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::EmbedSkeleton::Inventory': typeof SbomEmbedSkeletonInventoryComponent;
  }
}
