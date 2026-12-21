import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { FileEndpoints, FileService } from '@irene/api/services/file';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildFile } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';
import { recordRequestConfigs } from '@tests/utils';

describe('FileService.getFile', () => {
  it("reads a file's id, version and version code", async () => {
    const file = buildFile();

    server.use(
      http.get(buildAPITestURL(FileEndpoints.file(file.id)), () => HttpResponse.json(file))
    );

    await expect(FileService.getFile(file.id)).resolves.toEqual({
      id: String(file.id),
      version: file.version,
      versionCode: file.version_code,
    });
  });

  it('rejects when the file is not found', async () => {
    const file = buildFile();

    server.use(
      http.get(buildAPITestURL(FileEndpoints.file(file.id)), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const error = await FileService.getFile(file.id).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.NOT_FOUND);
  });

  it('carries the caller signal in place of the default timeout', async () => {
    const file = buildFile();
    const controller = new AbortController();

    server.use(
      http.get(buildAPITestURL(FileEndpoints.file(file.id)), () => HttpResponse.json(file))
    );

    const recorder = recordRequestConfigs();

    await FileService.getFile(file.id, controller.signal);
    recorder.stop();

    expect(recorder.latest()?.signal).toBe(controller.signal);
  });
});
