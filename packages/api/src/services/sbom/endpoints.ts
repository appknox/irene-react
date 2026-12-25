import { API_NAMESPACES } from '@irene/api/namespaces';

/** The address of the cryptography found in one SBOM file. */
const cryptoAssets = (sbFileId: number | string) =>
  `${API_NAMESPACES.v2}/sb_files/${encodeURIComponent(sbFileId)}/crypto_assets` as const;

/** Paths for what an SBOM scan found in one file. None takes a trailing slash. */
export const SbomEndpoints = {
  /** The cryptography found in the file, one page at a time. */
  cryptoAssets,

  /** Everything known about one asset, and where in the app it is. */
  cryptoAsset: (sbFileId: number | string, assetId: number | string) =>
    `${cryptoAssets(sbFileId)}/${encodeURIComponent(assetId)}` as const,

  /** How much of each type was found, how the scan ended and what it ran. */
  cryptoAssetSummary: (sbFileId: number | string) => `${cryptoAssets(sbFileId)}/summary` as const,
};
