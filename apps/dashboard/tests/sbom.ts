import { http, HttpResponse } from 'msw';

import { SbomEndpoints } from '@irene/api/services/sbom/endpoints';
import { buildCryptoAssetDetail, buildCryptoAssetSummary } from '@tests/factories';
import { server } from '@tests/server';

import type {
  ApiCryptoAsset,
  ApiCryptoAssetDetail,
  ApiCryptoAssetSummary,
} from '@irene/api/services/sbom';

/** Whether an asset is one these query parameters ask for, a parameter left out asking for all. */
function isAskedFor(asset: ApiCryptoAsset, params: URLSearchParams) {
  const text = params.get('q')?.toLowerCase() ?? '';
  const assetType = params.get('asset_type');
  const source = params.get('source');
  const strength = params.get('strength');

  return (
    asset.name.toLowerCase().includes(text) &&
    (assetType === null || asset.asset_type === assetType) &&
    (source === null || asset.sources.some((held) => held === source)) &&
    (strength === null || asset.strength === strength)
  );
}

/**
 * Answers the crypto asset list for the current test, filtered and paged as mycroft does.
 *
 * The order given is the order answered. mycroft matches `q` against component names and
 * locations as well; a list row carries neither, so here it is matched against the name.
 *
 * @param assets - Every asset the file holds, across all pages.
 * @returns The query string of each request so far, oldest first.
 */
export function mockCryptoAssets(assets: ApiCryptoAsset[]): URLSearchParams[] {
  const requests: URLSearchParams[] = [];

  server.use(
    http.get(`*/${SbomEndpoints.cryptoAssets('*')}`, ({ request }) => {
      const { pathname, searchParams } = new URL(request.url);

      requests.push(searchParams);

      const limit = Number(searchParams.get('limit'));
      const offset = Number(searchParams.get('offset'));
      const matching = assets.filter((asset) => isAskedFor(asset, searchParams));
      const pageAt = (start: number) => `${pathname}?limit=${limit}&offset=${start}`;

      return HttpResponse.json({
        count: matching.length,
        next: offset + limit < matching.length ? pageAt(offset + limit) : null,
        previous: offset > 0 ? pageAt(Math.max(0, offset - limit)) : null,
        results: matching.slice(offset, offset + limit),
      });
    })
  );

  return requests;
}

/**
 * Answers the detail of one crypto asset for the current test.
 *
 * @param overrides - Fields to set, merged over an algorithm with every field filled in.
 * @returns The detail answered, for a test to assert on.
 */
export function mockCryptoAsset(
  overrides: Partial<ApiCryptoAssetDetail> = {}
): ApiCryptoAssetDetail {
  const asset = buildCryptoAssetDetail(overrides);

  server.use(
    http.get(`*/${SbomEndpoints.cryptoAsset('*', asset.id)}`, () => HttpResponse.json(asset))
  );

  return asset;
}

/**
 * Answers the crypto asset summary for the current test.
 *
 * @param overrides - Fields to set, merged over a scan that finished.
 * @returns The summary answered, for a test to assert on.
 */
export function mockCryptoAssetSummary(
  overrides: Parameters<typeof buildCryptoAssetSummary>[0] = {}
): ApiCryptoAssetSummary {
  const summary = buildCryptoAssetSummary(overrides);

  server.use(
    http.get(`*/${SbomEndpoints.cryptoAssetSummary('*')}`, () => HttpResponse.json(summary))
  );

  return summary;
}
