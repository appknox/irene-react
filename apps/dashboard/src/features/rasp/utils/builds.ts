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
