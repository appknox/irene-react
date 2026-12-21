import { tagRecordForCaching } from '@irene/api/normalization';
import { apiRequest } from '@irene/api/request';
import type { ApiFileExploitability, ApiFileRisk } from '@irene/api/services/file';

import { FileEndpoints } from './endpoints';

/** Talks to the endpoints of one scanned file. */
export default class FileService {
  /**
   * Fetches the finding counts of one file, by severity.
   *
   * @param fileId - The file to count.
   * @returns The counts, keyed by the file rather than by an id of their own.
   */
  public static readonly getFileRisk = (fileId: number | string) =>
    apiRequest.get<ApiFileRisk>(FileEndpoints.risk(fileId));

  /**
   * Fetches how exploitable one file's findings are, by likelihood.
   *
   * The counts are tagged so the grading the server reports over the websocket
   * is written where they are already held, rather than fetched again.
   *
   * @param fileId - The file to grade.
   * @returns The counts, under the file's own id.
   */
  public static readonly getFileExploitability = async (fileId: number | string) =>
    tagRecordForCaching(
      'file-exploitability',
      await apiRequest.get<ApiFileExploitability>(FileEndpoints.exploitability(fileId))
    );
}
