import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  SBOM_REACHABILITY_SCAN_STATUS,
  SBOM_SCAN_STATUS,
  type SbomFile,
} from '@irene/api/services/sbom';

import { useWebsocketRecord } from '@irene/websocket';

import { sbomKeys } from '@/features/sbom/queries/keys';
import { fileOptions } from '@/queries/file';
import { relationState } from '@/relations/relation-state';

type ScanStatusChip =
  | { labelKey: 'chipStatus.neverInitiated'; color: 'default' }
  | {
      labelKey:
        | 'chipStatus.pending'
        | 'chipStatus.inProgress'
        | 'chipStatus.completed'
        | 'chipStatus.failed';
      color: 'warn' | 'success' | 'error';
    };

/**
 * The chip of an app's latest scan. An app with no SBOM file has never been
 * scanned; a status the server adds later reads as pending, as irene's does.
 */
export function scanStatusChip(file?: { status: number }): ScanStatusChip {
  if (!file) {
    return { labelKey: 'chipStatus.neverInitiated', color: 'default' };
  }

  switch (file.status) {
    case SBOM_SCAN_STATUS.IN_PROGRESS:
      return { labelKey: 'chipStatus.inProgress', color: 'warn' };

    case SBOM_SCAN_STATUS.COMPLETED:
      return { labelKey: 'chipStatus.completed', color: 'success' };

    case SBOM_SCAN_STATUS.FAILED:
      return { labelKey: 'chipStatus.failed', color: 'error' };

    case SBOM_SCAN_STATUS.PENDING:
    default:
      return { labelKey: 'chipStatus.pending', color: 'warn' };
  }
}

/** Whether the scan has completed, which is when its report can be opened. */
export const isSbomFileCompleted = (file: Pick<SbomFile, 'status'>) =>
  file.status === SBOM_SCAN_STATUS.COMPLETED;

type Reachable = Pick<SbomFile, 'reachabilityStatus'>;

/** Whether the reachability analysis is still queued or running. */
export const isReachabilityRunning = (file: Reachable) =>
  file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.PENDING ||
  file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.IN_PROGRESS;

/** Whether the reachability analysis ended without a result. */
export const isReachabilityNotRun = (file: Reachable) =>
  file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.FAILED ||
  file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.SKIPPED ||
  file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.TIMED_OUT;

/** Whether the scan has a reachability record, whatever the organisation's setting says now. */
export const hasReachabilityScan = (file: Reachable) =>
  // The type is `null` when absent; the undefined check is ported from irene, whose record may omit it.
  file.reachabilityStatus !== null && file.reachabilityStatus !== undefined;

/** Whether the scan has reachability to show: false without a record or after a skipped run. */
export const hasReachability = (file: Reachable) =>
  hasReachabilityScan(file) && file.reachabilityStatus !== SBOM_REACHABILITY_SCAN_STATUS.SKIPPED;

/** Whether the reachability analysis finished with a result. */
export const isReachabilityCompleted = (file: Reachable) =>
  hasReachability(file) && file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.COMPLETED;

/**
 * An SBOM scan with the related records a screen asks for.
 *
 * @param file - The SBOM scan, or nothing while it loads.
 * @param relations.build - Reads the uploaded file the scan ran against, for its version and version code.
 * @param relations.updates - Reads the scan and its component counts again when the
 *   server pushes the scan. One caller per screen asks, so a push is read once.
 */
export function useSbomFile(
  file: SbomFile | undefined,
  relations: { build?: boolean; updates?: boolean } = {}
) {
  const fetchBuild = relations.build === true && file !== undefined;

  const queryClient = useQueryClient();

  useWebsocketRecord('sbom-file', (pushed) => {
    /* Read again rather than written: the push is not known to carry the whole record. */
    if (relations.updates === true && file !== undefined && String(pushed.id) === file.id) {
      void queryClient.invalidateQueries({ queryKey: sbomKeys.file(file.id) });

      void queryClient.invalidateQueries({
        queryKey: sbomKeys.scanSummary(file.projectId, file.id),
      });

      /* Not read under the user: the tree is read again when next opened or shown. */
      for (const queryKey of sbomKeys.tree(file.id)) {
        void queryClient.invalidateQueries({ queryKey, refetchType: 'none' });
      }
    }
  });

  const build = useQuery({
    ...fileOptions(file?.fileId ?? ''),
    enabled: fetchBuild,
  });

  return { file, build: build.data, ...relationState([build]) };
}
