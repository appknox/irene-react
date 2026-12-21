import { apiRequest } from '@irene/api/request';
import type { ApiFile } from '@irene/api/services/file';

import { FileEndpoints } from './endpoints';

/** Talks to the file endpoints. */
export default class FileService {
  /**
   * Fetches one file.
   *
   * @param id - The file id.
   * @returns The file.
   */
  public static readonly getFile = (id: number | string) =>
    apiRequest.get<ApiFile>(FileEndpoints.detail(id));
}
