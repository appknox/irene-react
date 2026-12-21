import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { KnoxiqEndpoints, KnoxiqService } from '@irene/api/services/knoxiq';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';

const SCAN = { id: 12, file: 7375, status: 2 };

const scanUrl = (fileId: string) => buildAPITestURL(KnoxiqEndpoints.scan(fileId));

describe('KnoxiqService.triggerScan', () => {
  it('returns the scan the server started', async () => {
    server.use(http.post(scanUrl('7375'), () => HttpResponse.json(SCAN)));

    await expect(KnoxiqService.triggerScan(7375)).resolves.toEqual(SCAN);
  });

  it('reads a file named as text as the same file', async () => {
    server.use(http.post(scanUrl('7375'), () => HttpResponse.json(SCAN)));

    await expect(KnoxiqService.triggerScan('7375')).resolves.toEqual(SCAN);
  });

  it('rejects for a file the account cannot grade', async () => {
    server.use(
      http.post(scanUrl('7375'), () =>
        HttpResponse.json({ detail: 'Forbidden' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const error = await KnoxiqService.triggerScan(7375).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });

  /* A scan already running is refused, which the card reports rather than retries. */
  it('rejects where a scan is already under way', async () => {
    server.use(
      http.post(scanUrl('7375'), () =>
        HttpResponse.json({ detail: 'Already running' }, { status: HTTP_STATUS_CODES.BAD_REQUEST })
      )
    );

    const error = await KnoxiqService.triggerScan(7375).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.BAD_REQUEST);
  });
});

describe('KnoxiqEndpoints.scan', () => {
  it('names the file in the path, under the KnoxIQ namespace', () => {
    expect(KnoxiqEndpoints.scan(7375)).toBe('api/knoxiq/file/7375/knoxiq_scan/');
  });

  it('escapes an id that would otherwise change the path', () => {
    expect(KnoxiqEndpoints.scan('a/b')).toContain('a%2Fb');
  });
});
