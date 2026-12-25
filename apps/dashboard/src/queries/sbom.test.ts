import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { queryClient } from '@irene/api';
import { SbomEndpoints } from '@irene/api/services/sbom/endpoints';
import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  cryptoAssetOptions,
  cryptoAssetsOptions,
  cryptoAssetSummaryOptions,
  sbomKeys,
} from '@/queries/sbom';

import { buildCryptoAsset } from '@tests/factories';
import { mockCryptoAsset, mockCryptoAssets, mockCryptoAssetSummary } from '@tests/sbom';
import { server } from '@tests/server';

const SB_FILE_ID = 42;
const FIRST_PAGE = { limit: 25, offset: 0 };

describe('cryptoAssetsOptions', () => {
  it('reads one page out of all the file holds', async () => {
    const assets = [buildCryptoAsset(), buildCryptoAsset(), buildCryptoAsset()];

    mockCryptoAssets(assets);

    const page = await queryClient.fetchQuery(
      cryptoAssetsOptions(SB_FILE_ID, { limit: 2, offset: 2 })
    );

    expect(page.items).toEqual([assets[2]]);
    expect(page.count).toBe(assets.length);
  });

  it('holds each filter as an answer of its own, so one never stands in for another', async () => {
    const weak = buildCryptoAsset({ strength: 'weak' });
    const secure = buildCryptoAsset({ strength: 'secure' });
    const requests = mockCryptoAssets([weak, secure]);

    const all = await queryClient.fetchQuery(cryptoAssetsOptions(SB_FILE_ID, FIRST_PAGE));

    const weakOnly = await queryClient.fetchQuery(
      cryptoAssetsOptions(SB_FILE_ID, { ...FIRST_PAGE, strength: 'weak' })
    );

    expect(all.items).toEqual([weak, secure]);
    expect(weakOnly.items).toEqual([weak]);
    expect(requests).toHaveLength(2);
  });

  it('asks again for another file, so its assets are never read as this one’s', async () => {
    const requests = mockCryptoAssets([buildCryptoAsset()]);

    await queryClient.fetchQuery(cryptoAssetsOptions(SB_FILE_ID, FIRST_PAGE));
    await queryClient.fetchQuery(cryptoAssetsOptions(SB_FILE_ID + 1, FIRST_PAGE));

    expect(requests).toHaveLength(2);
  });
});

describe('cryptoAssetOptions', () => {
  it('reads everything known about one asset', async () => {
    const asset = mockCryptoAsset();

    await expect(queryClient.fetchQuery(cryptoAssetOptions(SB_FILE_ID, asset.id))).resolves.toEqual(
      asset
    );
  });
});

describe('cryptoAssetSummaryOptions', () => {
  it('reads the summary of a scan that did not finish as failed, not as an empty one', async () => {
    const summary = mockCryptoAssetSummary({ scan_status: 'failed', total: 0 });

    await expect(queryClient.fetchQuery(cryptoAssetSummaryOptions(SB_FILE_ID))).resolves.toEqual(
      summary
    );
  });

  it('rejects where the request fails, leaving nothing in the cache', async () => {
    server.use(
      http.get(`*/${SbomEndpoints.cryptoAssetSummary('*')}`, () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    await expect(queryClient.fetchQuery(cryptoAssetSummaryOptions(SB_FILE_ID))).rejects.toThrow(
      '404'
    );

    expect(queryClient.getQueryData(sbomKeys.cryptoAssetSummary(SB_FILE_ID))).toBeUndefined();
  });
});
