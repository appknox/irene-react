import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import { transformFile } from '@irene/api/utils/transforms';
import type { ApiFile } from '@irene/api/services/file';

import { FileEndpoints } from './endpoints';

/** Talks to the endpoint describing an uploaded file. */
export default class FileService {
  /**
   * Fetches one file.
   *
   * @param id - The file to read.
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The file's id and which build it is.
   */
  public static readonly getFile = async (id: number | string, signal?: AbortSignal) =>
    transformFile(
      await apiRequest.get<ApiFile>(FileEndpoints.file(id), {
        signal: signal ?? AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS),
      })
    );
}
