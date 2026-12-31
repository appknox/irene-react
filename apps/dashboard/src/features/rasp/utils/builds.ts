import { z } from 'zod';

import { RASP_BUILD_STATUSES } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** The status each build state is drawn in; a state not named here is a warning. */
const BUILD_STATUSES: Record<string, RaspStatus> = {
  ok: 'ok',
  succeeded: 'ok',
  failed: 'blocked',
  queued: 'off',
  running: 'monitoring',
};

/**
 * The status a build's state is drawn in: the row's own state, never a guess.
 * Done is green and failed red; queued waits grey and running is in progress;
 * anything else, a warning included, stays a warning.
 *
 * @param status - The build's state, as the API reports it.
 * @returns The status chip to draw.
 */
export const raspBuildStatus = (status: string): RaspStatus => BUILD_STATUSES[status] ?? 'warned';

/**
 * The status one stage of a build is drawn in: done, failed, or not reached.
 *
 * @param state - The stage's state, as the wrapper reports it.
 * @returns The status chip to draw.
 */
export function raspStageStatus(state: string): RaspStatus {
  if (state === 'ok' || state === 'done') {
    return 'ok';
  }

  return state === 'failed' ? 'blocked' : 'off';
}

/**
 * Whether a build was frozen at an older revision of its profile than the
 * profile now has. The later edit never rewrote the artefact, so the build is
 * behind; a build pinned to no profile (revision 0) never is.
 *
 * @param profileRevision - The revision the build pinned.
 * @param currentRevision - The profile's revision now, undefined when it is not known.
 * @returns True when the profile has moved past the build.
 */
export const isRaspBuildBehind = (profileRevision: number, currentRevision?: number) =>
  currentRevision !== undefined && profileRevision > 0 && profileRevision < currentRevision;

/**
 * What a build's state is called; one this console does not know reads as rasp-api names it.
 *
 * @param status - The build's state, as the API reports it.
 * @returns Its name.
 */
export function raspBuildStatusName(status: string) {
  const known = RASP_BUILD_STATUSES.find((name) => name === status);

  return known ? akMT(`rasp.apps.builds.status.${known}`) : status;
}

/** How much larger protection may make an app, in bytes. */
export const RASP_SIZE_BUDGET = 5 * 1_048_576;

/**
 * How much protection added to an app's file.
 *
 * @param build - The sizes of the uploaded and the protected file.
 * @returns The bytes added, null unless both sizes are known.
 */
export const raspAddedBytes = ({
  sourceBytes,
  outputBytes,
}: Readonly<{ sourceBytes?: number | null; outputBytes?: number | null }>) =>
  typeof sourceBytes === 'number' && typeof outputBytes === 'number'
    ? outputBytes - sourceBytes
    : null;

/**
 * States a size in megabytes, to one decimal.
 *
 * @param bytes - The size.
 * @returns It, e.g. `3.1`.
 */
export const raspMegabytes = (bytes: number) => (bytes / 1_048_576).toFixed(1);

/** The parts of the wrapper's report the console reads; one that is malformed is left out. */
const reportSchema = z.object({
  protections: z
    .array(
      z.object({
        id: z.string(),
        requested: z.boolean(),
        status: z.string(),
        reason: z.string().catch(''),
        target: z.string().catch(''),
      })
    )
    .catch([]),
  warnings: z.array(z.string()).catch([]),
});

/**
 * Reads what the wrapper reported about a build.
 *
 * @param report - The report, as rasp-api kept it.
 * @returns What was asked of the wrapper and how it went, and what it warned about.
 */
export function readRaspBuildReport(report: Record<string, unknown> | null) {
  const { protections, warnings } = reportSchema.parse(report ?? {});

  return { requested: protections.filter(({ requested }) => requested), warnings };
}
