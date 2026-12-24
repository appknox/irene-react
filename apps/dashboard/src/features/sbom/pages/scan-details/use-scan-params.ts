import { useState } from 'react';

import { readScanDetailsParams, type ScanDetailsSearch } from '@/features/sbom/utils/list-params';
import { isReachabilityCompleted } from '@/relations/sbom';
import type { SbomFile } from '@irene/api/services/sbom';

/**
 * The scan details params. The view of an address without `tab` is decided from
 * the reachability status first read of each scan, as irene's constructor does,
 * so a status that changes under the user does not move them.
 *
 * @param search - The address's search.
 * @param file - The scan, or nothing while it loads.
 */
export function useScanParams(search: ScanDetailsSearch, file: SbomFile | undefined) {
  const [opening, setOpening] = useState<{ fileId: string; onInsights: boolean }>();

  if (file !== undefined && opening?.fileId !== file.id) {
    setOpening({ fileId: file.id, onInsights: isReachabilityCompleted(file) });
  }

  return file && opening ? readScanDetailsParams(search, file, opening.onInsights) : null;
}
