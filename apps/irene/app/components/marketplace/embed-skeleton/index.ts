import Component from '@glimmer/component';

/** The CI/CD plugins and the integrations, which the page lists one after the other. */
const SECTION_COUNT = 2;

/** As many cards as a group fills a row with on a wide viewport. */
const CARD_COUNT = 4;

/**
 * The frame the marketplace sits in while the React bundle is on its way.
 */
export default class MarketplaceEmbedSkeletonComponent extends Component {
  get sections() {
    return Array.from({ length: SECTION_COUNT }, (_value, index) => index);
  }

  get cards() {
    return Array.from({ length: CARD_COUNT }, (_value, index) => index);
  }
}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Marketplace::EmbedSkeleton': typeof MarketplaceEmbedSkeletonComponent;
  }
}
