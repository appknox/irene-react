import { hashKey, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useRef } from 'react';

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
 * scanned; a status the server adds later reads as pending.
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
  // The type is `null` when absent; the undefined check covers a record that omits the key.
  file.reachabilityStatus !== null && file.reachabilityStatus !== undefined;

/** Whether the scan has reachability to show: false without a record or after a skipped run. */
export const hasReachability = (file: Reachable) =>
  hasReachabilityScan(file) && file.reachabilityStatus !== SBOM_REACHABILITY_SCAN_STATUS.SKIPPED;

/** Whether the reachability analysis finished with a result. */
export const isReachabilityCompleted = (file: Reachable) =>
  hasReachability(file) && file.reachabilityStatus === SBOM_REACHABILITY_SCAN_STATUS.COMPLETED;

/** The lists a scan's status is shown in: the apps, and the past analyses of each. */
const SCAN_LISTS = [sbomKeys.projectsAll(), sbomKeys.projectFilesAll()];

/**
 * What reads the queries under some keys again: at once where a screen has them
 * open, and otherwise when one next opens them.
 *
 * Keys asked for while a read is on its way are read once more after it, however
 * many times they were asked for, so a run of pushes sends no request for each
 * and the last of them is still followed by a read.
 */
function useReadAgain() {
  const queryClient = useQueryClient();
  const asked = useRef(new Map<string, QueryKey>());
  const isReading = useRef(false);

  return async (queryKeys: QueryKey[]) => {
    for (const queryKey of queryKeys) {
      asked.current.set(hashKey(queryKey), queryKey);
    }

    if (isReading.current) {
      return;
    }

    isReading.current = true;

    while (asked.current.size > 0) {
      const batch = [...asked.current.values()];

      asked.current.clear();
      await Promise.all(batch.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    }

    isReading.current = false;
  };
}

/**
 * Keeps a list of apps or of scans up to date with the scans the server pushes:
 * the list is read again, and what was read of the pushed scan before is not
 * shown again when it is opened. One caller per page asks, so a push is read once.
 */
export function useSbomScanListUpdates() {
  const readAgain = useReadAgain();

  /* Read again rather than written: the push is not known to carry the whole record. */
  useWebsocketRecord('sbom-file', (pushed) => {
    void readAgain([...SCAN_LISTS, sbomKeys.file(String(pushed.id)), sbomKeys.scanSummariesAll()]);
  });
}

/**
 * An SBOM scan with the related records a screen asks for.
 *
 * @param file - The SBOM scan, or nothing while it loads.
 * @param relations.build - Reads the uploaded file the scan ran against, for its version and version code.
 * @param relations.updates - Reads the scan and its component counts again when the
 *   server pushes the scan, and the lists of scans when next opened, whichever
 *   scan is pushed. One caller per screen asks, so a push is read once.
 */
export function useSbomFile(
  file: SbomFile | undefined,
  relations: { build?: boolean; updates?: boolean } = {}
) {
  const fetchBuild = relations.build === true && file !== undefined;

  const queryClient = useQueryClient();
  const readAgain = useReadAgain();

  useWebsocketRecord('sbom-file', (pushed) => {
    if (relations.updates === true) {
      void readAgain(SCAN_LISTS);
    }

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
