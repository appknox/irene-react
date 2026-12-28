import { http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildCryptoAsset,
  buildCryptoAssetDetail,
  buildCryptoAssetSummary,
  buildCryptoCertificateDetail,
} from '@tests/factories';

import { REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { SbomEndpoints, SbomService } from '@irene/api/services/sbom';
import { buildAPITestURL, server } from '@tests/server';
import { buildDrfPage, recordRequestConfigs } from '@tests/utils';

const SB_FILE_ID = 42;
const ASSET_ID = 7;
const LIST_URL = buildAPITestURL(SbomEndpoints.cryptoAssets(SB_FILE_ID));
const DETAIL_URL = buildAPITestURL(SbomEndpoints.cryptoAsset(SB_FILE_ID, ASSET_ID));
const SUMMARY_URL = buildAPITestURL(SbomEndpoints.cryptoAssetSummary(SB_FILE_ID));

/** Answers the list with this response, and keeps the query string it was asked with. */
function interceptList(respond: () => Response) {
  const seen: { params: URLSearchParams } = { params: new URLSearchParams() };

  server.use(
    http.get(LIST_URL, ({ request }) => {
      seen.params = new URL(request.url).searchParams;

      return respond();
    })
  );

  return seen;
}

describe('SbomEndpoints', () => {
  it('names every address without a trailing slash', () => {
    expect(SbomEndpoints.cryptoAssets(SB_FILE_ID)).toBe('api/v2/sb_files/42/crypto_assets');

    expect(SbomEndpoints.cryptoAsset(SB_FILE_ID, ASSET_ID)).toBe(
      'api/v2/sb_files/42/crypto_assets/7'
    );

    expect(SbomEndpoints.cryptoAssetSummary(SB_FILE_ID)).toBe(
      'api/v2/sb_files/42/crypto_assets/summary'
    );
  });

  it('encodes an id that would otherwise change the path', () => {
    expect(SbomEndpoints.cryptoAsset('4/2', '7/8')).toBe(
      'api/v2/sb_files/4%2F2/crypto_assets/7%2F8'
    );
  });
});

describe('the timeout on what a file holds', () => {
  it.each([
    ['the list', () => SbomService.getCryptoAssets(SB_FILE_ID, { limit: 25, offset: 0 })],
    ['one asset', () => SbomService.getCryptoAsset(SB_FILE_ID, ASSET_ID)],
    ['the summary', () => SbomService.getCryptoAssetSummary(SB_FILE_ID)],
  ])(
    'abandons %s after the time every request gets, so a hung server ends in an error',
    async (_what, request) => {
      server.use(
        http.get(buildAPITestURL('api/v2/sb_files/*'), () => HttpResponse.json(buildDrfPage([])))
      );

      const timeout = vi.spyOn(AbortSignal, 'timeout');
      const recorder = recordRequestConfigs();

      onTestFinished(() => timeout.mockRestore());

      await request();
      recorder.stop();

      expect(timeout).toHaveBeenCalledExactlyOnceWith(REQUEST_ABORT_TIMEOUT_MS);
      expect(recorder.latest()?.signal).toBe(timeout.mock.results[0]?.value);
    }
  );
});

describe('SbomService.getCryptoAssets', () => {
  it('returns the results as items with a count, exactly as the server sent each one', async () => {
    const assets = [buildCryptoAsset(), buildCryptoAsset()];
    const next = `/${SbomEndpoints.cryptoAssets(SB_FILE_ID)}?limit=2&offset=2`;

    interceptList(() => HttpResponse.json(buildDrfPage(assets, { count: 5, next })));

    await expect(SbomService.getCryptoAssets(SB_FILE_ID, { limit: 2, offset: 0 })).resolves.toEqual(
      {
        items: assets,
        count: 5,
        hasNext: true,
        hasPrevious: false,
        nextUrl: next,
        previousUrl: null,
      }
    );
  });

  it('sends every filter it is given', async () => {
    const seen = interceptList(() => HttpResponse.json(buildDrfPage([])));

    await SbomService.getCryptoAssets(SB_FILE_ID, {
      limit: 25,
      offset: 50,
      q: 'AES',
      asset_type: 'key_material',
      source: 'open_source',
      strength: 'weak',
    });

    expect(Object.fromEntries(seen.params)).toEqual({
      limit: '25',
      offset: '50',
      q: 'AES',
      asset_type: 'key_material',
      source: 'open_source',
      strength: 'weak',
    });
  });

  it('sends no filter it was not given, since the server reads any present value as one', async () => {
    const seen = interceptList(() => HttpResponse.json(buildDrfPage([])));

    await SbomService.getCryptoAssets(SB_FILE_ID, {
      limit: 25,
      offset: 0,
      q: undefined,
      strength: undefined,
    });

    expect([...seen.params.keys()]).toEqual(['limit', 'offset']);
  });

  it('rejects rather than returning an empty page, which would read as a clean file', async () => {
    interceptList(() => HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR }));

    await expect(SbomService.getCryptoAssets(SB_FILE_ID, { limit: 25, offset: 0 })).rejects.toThrow(
      '500'
    );
  });
});

describe('SbomService.getCryptoAsset', () => {
  it.each([
    ['an algorithm', buildCryptoAssetDetail],
    ['a certificate', buildCryptoCertificateDetail],
  ])('reads everything known about %s', async (_kind, build) => {
    const asset = build({ id: ASSET_ID });

    server.use(http.get(DETAIL_URL, () => HttpResponse.json(asset)));

    await expect(SbomService.getCryptoAsset(SB_FILE_ID, ASSET_ID)).resolves.toEqual(asset);
  });

  it('rejects with a 404 for an asset the file does not hold', async () => {
    server.use(
      http.get(DETAIL_URL, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    await expect(SbomService.getCryptoAsset(SB_FILE_ID, ASSET_ID)).rejects.toThrow('404');
  });
});

describe('SbomService.getCryptoAssetSummary', () => {
  it.each(['completed', 'failed', 'not_scanned'] as const)(
    'reads the counts, the tools and a scan status of %s',
    async (scan_status) => {
      const summary = buildCryptoAssetSummary({ scan_status });

      server.use(http.get(SUMMARY_URL, () => HttpResponse.json(summary)));

      await expect(SbomService.getCryptoAssetSummary(SB_FILE_ID)).resolves.toEqual(summary);
    }
  );

  it('rejects with a 404 on a server that has no such endpoint', async () => {
    server.use(
      http.get(SUMMARY_URL, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND }))
    );

    await expect(SbomService.getCryptoAssetSummary(SB_FILE_ID)).rejects.toThrow('404');
  });
});
