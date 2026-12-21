import { manualScanIsRequested } from '@/relations/project';
import type { ApiProjectLastFile } from '@irene/api/services/project';
import type { AkProjectCardScanState } from '@irene/ui/ak-project-card/helpers';

/**
 * How far a scan has got, from whether it has finished.
 *
 * @param isDone - Whether the scan has finished. A file without the flag has not.
 * @returns The state the card reads it in.
 */
export const scanState = (isDone = false): AkProjectCardScanState => (isDone ? 'done' : 'pending');

/**
 * How far the manual scan has got.
 *
 * A manual scan that has been asked for and not started is read apart from one
 * simply waiting, because the second is waiting on nobody.
 *
 * @param file - The upload the scan belongs to.
 * @returns The state the card reads it in.
 */
export function manualScanState(file: ApiProjectLastFile | undefined): AkProjectCardScanState {
  if (file === undefined) {
    return 'pending';
  }

  if (file.is_manual_done) {
    return 'done';
  }

  return manualScanIsRequested(file) ? 'requested' : 'pending';
}
