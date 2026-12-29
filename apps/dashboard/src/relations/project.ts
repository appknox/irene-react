import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ENUMS } from '@irene/enums';
import { useWebsocketRecord } from '@irene/websocket';
import type { ApiFileRisk } from '@irene/api/services/file';
import type { ApiProject, ApiProjectLastFile } from '@irene/api/services/project';

import {
  projectFileExploitabilityOptions,
  projectFileRiskOptions,
  projectKeys,
} from '@/features/projects/queries/projects';

import { relationState } from '@/relations/relation-state';

/*
  What a project record means, as functions of the record itself: the questions the listing asks
  of it, answered in one place so the table row and the card cannot answer the same question
  differently. They stay plain functions because the table's column definitions ask them outside
  a component, and because they compose with each other.
*/

/** Whether anything has been uploaded to the project yet. */
export const hasFiles = (project: ApiProject) => project.last_file !== null;

/** Whether the project holds more than one upload, which the compare and all-uploads actions need. */
export const hasMultipleFiles = (project: ApiProject) => project.file_count > 1;

export const isAndroid = (project: ApiProject) => project.platform === ENUMS.PLATFORM.ANDROID;
export const isIos = (project: ApiProject) => project.platform === ENUMS.PLATFORM.IOS;
export const isWindows = (project: ApiProject) => project.platform === ENUMS.PLATFORM.WINDOWS;

/** Whether a penetration test can be asked for, which gates the PT scan-status row. */
export const isManualScanAvailable = (project: ApiProject) => project.is_manual_scan_available;

/** Whether untested findings are counted, which gates the untested severity chip. */
export const showsUnknownAnalysis = (project: ApiProject) => project.show_unknown_analysis;

/** Whether the row's action menu can be opened. irene disables it on a file with no icon. */
export const hasRowActions = (project: ApiProject) => Boolean(project.last_file?.icon_url);

/** Whether a requested penetration test has been asked for but not finished. */
export const manualScanIsRequested = (file: ApiProjectLastFile) =>
  file.manual > ENUMS.MANUAL.NONE && !file.is_manual_done;

/** Whether the file was scanned before KnoxIQ, which is what still allows it to be compared. */
export const isLegacyKnoxIqScan = (file: ApiProjectLastFile) =>
  file.knoxiq_status === ENUMS.KNOXIQ_SCAN_STATUS.LEGACY;

/** Whether KnoxIQ has finished grading the file. */
export const isCompletedKnoxIqScan = (file: ApiProjectLastFile) =>
  file.knoxiq_status === ENUMS.KNOXIQ_SCAN_STATUS.COMPLETED;

/** Whether KnoxIQ's grading of the file failed. */
export const isErroredKnoxIqScan = (file: ApiProjectLastFile) =>
  file.knoxiq_status === ENUMS.KNOXIQ_SCAN_STATUS.ERRORED;

/** Whether KnoxIQ has not been asked to grade the file, which is what offers the control to ask. */
export const isNotTriggeredKnoxIqScan = (file: ApiProjectLastFile) =>
  file.knoxiq_status === ENUMS.KNOXIQ_SCAN_STATUS.NOT_TRIGGERED;

/*
  How far KnoxIQ has got with the file, which the card is accented by: a file it
  graded before KnoxIQ existed, one it has finished, or one still to come.
*/
export type KnoxIqScanProgress = 'legacy' | 'done' | 'pending';

/**
 * How far KnoxIQ has got with a file.
 *
 * @param file - The upload, absent on a project nothing has been uploaded to.
 * @returns Which of the three states the card reads it as; `legacy` where there is no file.
 */
export function getKnoxIqScanProgress(file: ApiProjectLastFile | undefined): KnoxIqScanProgress {
  if (file === undefined || isLegacyKnoxIqScan(file)) {
    return 'legacy';
  }

  return isCompletedKnoxIqScan(file) ? 'done' : 'pending';
}

/**
 * Whether the card offers a control to ask KnoxIQ to grade the file.
 *
 * A file KnoxIQ grades on its own is never asked for by hand, however far it
 * has got.
 *
 * @param file - The upload, absent on a project nothing has been uploaded to.
 * @returns Whether the control is offered.
 */
export function offersKnoxIqScan(file: ApiProjectLastFile | undefined) {
  if (file === undefined || file.is_knoxiq_automated) {
    return false;
  }

  return isNotTriggeredKnoxIqScan(file);
}

/** Every question the listing asks of a project, false for a project that has not loaded. */
export function projectStates(project: ApiProject | undefined) {
  const isTrue = (state: (project: ApiProject) => boolean) =>
    project !== undefined && state(project);

  return {
    hasFiles: isTrue(hasFiles),
    hasKnoxIqGrading: project?.last_file != null && !isLegacyKnoxIqScan(project.last_file),
    hasMultipleFiles: isTrue(hasMultipleFiles),
    hasRowActions: isTrue(hasRowActions),
    isAndroid: isTrue(isAndroid),
    isIos: isTrue(isIos),
    isWindows: isTrue(isWindows),
    isManualScanAvailable: isTrue(isManualScanAvailable),
    showsUnknownAnalysis: isTrue(showsUnknownAnalysis),
  };
}

/**
 * A project as a screen reads it: the record, every question that can be asked
 * of it, the file it was last uploaded as, and that file's findings.
 *
 * The findings are only fetched when the screen asks for them, so a row with
 * the severity column hidden costs no request. The predicates above are the
 * same answers for a caller that is not a component, such as the table's
 * column definitions.
 *
 * @param project - The project on screen, absent while its row loads.
 * @param relations - Which related records to fetch; none by default.
 */
export function useProject(
  project: ApiProject | undefined,
  relations: { risk?: boolean; exploitability?: boolean } = {}
) {
  const queryClient = useQueryClient();
  const lastFile = project?.last_file ?? undefined;
  const fetchFileRisk = relations.risk === true && lastFile !== undefined;
  const risk = useQuery({ ...projectFileRiskOptions(lastFile?.id ?? ''), enabled: fetchFileRisk });

  // Only a file KnoxIQ has graded has a grading to read.
  const fetchExploitability =
    relations.exploitability === true && lastFile !== undefined && !isLegacyKnoxIqScan(lastFile);

  const exploitability = useQuery({
    ...projectFileExploitabilityOptions(lastFile?.id ?? ''),
    enabled: fetchExploitability,
  });

  /*
    The server recounts the findings as a scan progresses and sends the new
    counts as a `file-risk`, which names the file it counts rather than an id
    of its own. The counts are never stale, so they are written where they are
    held instead of being asked for again.
  */
  useWebsocketRecord('file-risk', (pushed) => {
    if (lastFile === undefined || String(pushed.file) !== String(lastFile.id)) {
      return;
    }

    queryClient.setQueryData<ApiFileRisk>(projectKeys.fileRisk(lastFile.id), (cached) =>
      cached === undefined ? cached : { ...cached, ...pushed }
    );
  });

  return {
    project,
    lastFile,
    risk: risk.data,
    exploitability: exploitability.data,
    isExploitabilityPending: fetchExploitability && exploitability.isPending,
    ...relationState([risk]),
    ...projectStates(project),
  };
}
