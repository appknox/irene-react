import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useWebsocketRecord } from '@irene/websocket';
import { skFileRiskOptions, storeknoxKeys } from '@/features/storeknox/queries/inventory';
import { relationState } from '@/relations/relation-state';
import type { ApiSkCoreFile } from '@irene/api/services/storeknox';

/** The static scan progress at which the findings, and so the counts, are final. */
const STATIC_SCAN_COMPLETE = 100;

/**
 * An Appknox file as a screen reads it: the record and its finding counts.
 *
 * The counts are read again when the file's static scan reaches 100. The server
 * recomputes them then but sends no `file-risk` of its own, so the summary would
 * otherwise keep the counts it was last pushed mid-scan.
 *
 * @param file - The file on screen, absent while it loads.
 */
export function useSkCoreFile(file: ApiSkCoreFile | undefined) {
  const queryClient = useQueryClient();
  const risk = useQuery({ ...skFileRiskOptions(file?.id ?? ''), enabled: file !== undefined });

  useWebsocketRecord('file', (pushed) => {
    if (file && pushed.id === file.id && pushed.static_scan_progress === STATIC_SCAN_COMPLETE) {
      void queryClient.invalidateQueries({ queryKey: storeknoxKeys.fileRisk(file.id) });
    }
  });

  return { file, risk: risk.data, ...relationState([risk]) };
}
