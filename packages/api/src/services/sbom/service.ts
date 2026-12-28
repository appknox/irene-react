import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformPaginatedResponse } from '@irene/api/utils/transforms';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import type {
  ApiCryptoAsset,
  ApiCryptoAssetDetail,
  ApiCryptoAssetListRequest,
  ApiCryptoAssetSummary,
} from '@irene/api/services/sbom';

import { SbomEndpoints } from './endpoints';

/** Talks to the endpoints for what an SBOM scan found in one file. */
export default class SbomService {
  /**
   * Fetches a page of the cryptography found in one file.
   *
   * @param sbFileId - The SBOM file to read.
   * @param params - The page size, the offset and the filters.
   * @returns The assets on the page, the count across every page, and whether there is more either side.
   */
  public static readonly getCryptoAssets = async (
    sbFileId: number | string,
    params: ApiCryptoAssetListRequest
  ) => {
    const url = SbomEndpoints.cryptoAssets(sbFileId);

    const page = await apiRequest.get<ApiPageEnvelope<ApiCryptoAsset>>(url, {
      params,
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

    return transformPaginatedResponse(page);
  };

  /**
   * Fetches everything known about one asset.
   *
   * @param sbFileId - The SBOM file it was found in.
   * @param assetId - The asset to read.
   * @returns The asset, why it is rated as it is, and where in the app it is.
   */
  public static readonly getCryptoAsset = (sbFileId: number | string, assetId: number | string) =>
    apiRequest.get<ApiCryptoAssetDetail>(SbomEndpoints.cryptoAsset(sbFileId, assetId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });

  /**
   * Fetches what the cryptography scan of one file came to.
   *
   * @param sbFileId - The SBOM file to read.
   * @returns The counts, how the scan ended, the tools it ran and what it could not look at.
   */
  public static readonly getCryptoAssetSummary = (sbFileId: number | string) =>
    apiRequest.get<ApiCryptoAssetSummary>(SbomEndpoints.cryptoAssetSummary(sbFileId), {
      signal: AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
    });
}
