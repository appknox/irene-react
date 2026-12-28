import Component from '@glimmer/component';

/**
 * Holds the place of the CBOM screen while the React app and its data are on their way, in the
 * shape that screen takes.
 */
export default class SbomScanDetailsCbomSkeletonComponent extends Component {}

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::ScanDetails::CbomSkeleton': typeof SbomScanDetailsCbomSkeletonComponent;
  }
}
