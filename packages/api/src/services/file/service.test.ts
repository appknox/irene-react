import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { tagRecordForCaching } from '@irene/api/normalization';
import { FileEndpoints, FileService } from '@irene/api/services/file';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';

const RISK = {
  file: 7375,
  rating: 3,
  risk_count_critical: 1,
  risk_count_high: 2,
  risk_count_medium: 3,
  risk_count_low: 4,
  risk_count_passed: 5,
  risk_count_unknown: 6,
  overridden_passed_risk_count: 1,
};

const riskUrl = (fileId: string) => buildAPITestURL(FileEndpoints.risk(fileId));

describe('FileService.getFileRisk', () => {
  it('returns the counts of the file it was asked for', async () => {
    server.use(http.get(riskUrl('7375'), () => HttpResponse.json(RISK)));

    await expect(FileService.getFileRisk(7375)).resolves.toEqual(RISK);
  });

  it('reads a file named as text as the same file', async () => {
    server.use(http.get(riskUrl('7375'), () => HttpResponse.json(RISK)));

    await expect(FileService.getFileRisk('7375')).resolves.toEqual(RISK);
  });

  it('rejects for a file the account cannot see', async () => {
    server.use(
      http.get(riskUrl('7375'), () =>
        HttpResponse.json({ detail: 'Forbidden' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const error = await FileService.getFileRisk(7375).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });

  it('rejects for a file that is not there', async () => {
    server.use(
      http.get(riskUrl('404'), () =>
        HttpResponse.json({ detail: 'Not found' }, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const error = await FileService.getFileRisk(404).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.NOT_FOUND);
  });
});

describe('FileEndpoints.risk', () => {
  it('names the file in the path', () => {
    expect(FileEndpoints.risk(7375)).toContain('/files/7375/risk');
  });

  it('escapes an id that would otherwise change the path', () => {
    expect(FileEndpoints.risk('a/b')).toContain('a%2Fb');
  });
});

const EXPLOITABILITY = {
  id: 7375,
  exploitability_count_high: 3,
  exploitability_count_medium: 2,
  exploitability_count_low: 1,
  exploitability_count_passed: 4,
  exploitability_count_unknown: 0,
};

const exploitabilityUrl = (fileId: string) => buildAPITestURL(FileEndpoints.exploitability(fileId));

describe('FileService.getFileExploitability', () => {
  it('returns the counts of the file it was asked for', async () => {
    server.use(http.get(exploitabilityUrl('7375'), () => HttpResponse.json(EXPLOITABILITY)));

    await expect(FileService.getFileExploitability(7375)).resolves.toMatchObject(EXPLOITABILITY);
  });

  /* Untagged, an update the server sends for these counts would have nowhere to land. */
  it('tags the counts, so the server can update them where they are held', async () => {
    server.use(http.get(exploitabilityUrl('7375'), () => HttpResponse.json(EXPLOITABILITY)));

    await expect(FileService.getFileExploitability(7375)).resolves.toEqual(
      tagRecordForCaching('file-exploitability', EXPLOITABILITY)
    );
  });

  it('rejects for a file the account cannot see', async () => {
    server.use(
      http.get(exploitabilityUrl('7375'), () =>
        HttpResponse.json({ detail: 'Forbidden' }, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const error = await FileService.getFileExploitability(7375).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });

  /* A file graded before KnoxIQ has no grading to read. */
  it('rejects for a file that was never graded', async () => {
    server.use(
      http.get(exploitabilityUrl('7375'), () =>
        HttpResponse.json({ detail: 'Not found' }, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const error = await FileService.getFileExploitability(7375).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.NOT_FOUND);
  });
});

describe('FileEndpoints.exploitability', () => {
  it('names the file in the path', () => {
    expect(FileEndpoints.exploitability(7375)).toContain('/files/7375/exploitability');
  });
});
