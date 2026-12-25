import templateOnly from '@ember/component/template-only';

/**
 * Holds the place of the CBOM screen while the React app and its data are on their way, in the
 * shape that screen takes.
 */
const SbomScanDetailsCbomSkeletonComponent = templateOnly();

export default SbomScanDetailsCbomSkeletonComponent;

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry {
    'Sbom::ScanDetails::CbomSkeleton': typeof SbomScanDetailsCbomSkeletonComponent;
  }
}
