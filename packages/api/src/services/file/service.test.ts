import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { FileEndpoints, FileService } from '@irene/api/services/file';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildFile } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';
import { recordRequestConfigs } from '@tests/utils';

describe('FileService.getFile', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('gives up when the caller cancels, and carries a timeout besides', async () => {
    const file = buildFile();
    const caller = new AbortController();
    const timeout = new AbortController();

    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);

    server.use(
      http.get(buildAPITestURL(FileEndpoints.file(file.id)), () => HttpResponse.json(file))
    );

    const recorder = recordRequestConfigs();

    await FileService.getFile(file.id, caller.signal);
    await FileService.getFile(file.id, new AbortController().signal);
    recorder.stop();

    const [cancelled, unanswered] = recorder.configs.map(({ signal }) => signal);

    caller.abort();
    expect(cancelled?.aborted).toBe(true);
    expect(unanswered?.aborted).toBe(false);

    timeout.abort();
    expect(unanswered?.aborted).toBe(true);
  });
});
