import { apiRequest } from '@irene/api/request';
import type { ApiKnoxiqScan } from '@irene/api/services/knoxiq';

import { KnoxiqEndpoints } from './endpoints';

/** Talks to the KnoxIQ endpoints of one scanned file. */
export default class KnoxiqService {
  /**
   * Asks for a KnoxIQ scan of one file.
   *
   * The server answers with the scan it started; how far it gets afterwards
   * reaches a screen as a `file` record over the websocket.
   *
   * @param fileId - The file to grade.
   * @returns The scan the server started.
   */
  public static readonly triggerScan = (fileId: number | string) =>
    apiRequest.post<ApiKnoxiqScan>(KnoxiqEndpoints.scan(fileId), {});
}
