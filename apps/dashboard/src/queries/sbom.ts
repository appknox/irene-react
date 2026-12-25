import { queryOptions } from '@tanstack/react-query';
import { SbomService, type ApiCryptoAssetListRequest } from '@irene/api/services/sbom';

/** The cache keys for what an SBOM scan found in a file. */
export const sbomKeys = {
  all: () => ['sbom'] as const,

  cryptoAssets: (sbFileId: number | string, params: ApiCryptoAssetListRequest) =>
    [...sbomKeys.all(), sbFileId, 'crypto-assets', params] as const,

  cryptoAsset: (sbFileId: number | string, assetId: number | string) =>
    [...sbomKeys.all(), sbFileId, 'crypto-asset', assetId] as const,

  cryptoAssetSummary: (sbFileId: number | string) =>
    [...sbomKeys.all(), sbFileId, 'crypto-asset-summary'] as const,
};

/**
 * Builds the query for one page of the cryptography found in a file.
 *
 * @param sbFileId - The SBOM file to read.
 * @param params - The page size, the offset and the filters.
 * @returns Query options resolving to the page, and the count across every page.
 */
export const cryptoAssetsOptions = (sbFileId: number | string, params: ApiCryptoAssetListRequest) =>
  queryOptions({
    queryKey: sbomKeys.cryptoAssets(sbFileId, params),
    queryFn: () => SbomService.getCryptoAssets(sbFileId, params),
  });

/**
 * Builds the query for everything known about one asset.
 *
 * @param sbFileId - The SBOM file it was found in.
 * @param assetId - The asset to read.
 * @returns Query options resolving to the asset and where in the app it is.
 */
export const cryptoAssetOptions = (sbFileId: number | string, assetId: number | string) =>
  queryOptions({
    queryKey: sbomKeys.cryptoAsset(sbFileId, assetId),
    queryFn: () => SbomService.getCryptoAsset(sbFileId, assetId),
  });

/**
 * Builds the query for what the cryptography scan of a file came to.
 *
 * Read it before the list: a scan that failed reports counts of zero, and only
 * `scan_status` tells that apart from a file with nothing in it.
 *
 * @param sbFileId - The SBOM file to read.
 * @returns Query options resolving to the counts and how the scan ended.
 */
export const cryptoAssetSummaryOptions = (sbFileId: number | string) =>
  queryOptions({
    queryKey: sbomKeys.cryptoAssetSummary(sbFileId),
    queryFn: () => SbomService.getCryptoAssetSummary(sbFileId),
  });
