import Component from '@glimmer/component';

/** The width of each feature's line, in the two groups the page draws them in. */
const FEATURE_GROUPS = [
  { titleWidth: '45px', featureWidths: ['480px', '286px', '518px', '647px'] },
  { titleWidth: '55px', featureWidths: ['501px', '520px', '471px', '469px'] },
];

/**
 * The frame the SBOM upselling sits in while the React bundle is on its way.
 */
export default class SbomEmbedSkeletonUpsellingComponent extends Component {
  get featureGroups() {
    return FEATURE_GROUPS;
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::EmbedSkeleton::Upselling': typeof SbomEmbedSkeletonUpsellingComponent;
  }
}
