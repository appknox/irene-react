import { apiRequest, withAbortTimeout } from '@irene/api/request';
import { transformFile } from '@irene/api/utils/transforms';
import type { ApiFile } from '@irene/api/services/file';

import { FileEndpoints } from './endpoints';

/** Talks to the endpoint describing an uploaded file. */
export default class FileService {
  /**
   * Fetches one file.
   *
   * @param id - The file to read.
   * @param signal - Cancels the request before the default timeout does.
   * @returns The file's id and which build it is.
   */
  public static readonly getFile = async (id: number | string, signal?: AbortSignal) =>
    transformFile(
      await apiRequest.get<ApiFile>(FileEndpoints.file(id), {
        signal: withAbortTimeout(signal),
      })
    );
}
