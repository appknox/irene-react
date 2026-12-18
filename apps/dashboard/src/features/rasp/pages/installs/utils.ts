import { akMT } from '@irene/translations/intl';
import { RASP_INSTALL_STATES, type RaspInstallState } from '@/features/rasp/queries/installs';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** The score from which an install reads as high risk, as rasp-api marks it risky. */
const HIGH_RISK_SCORE = 70;

/** The score from which an install reads as elevated. */
const ELEVATED_RISK_SCORE = 40;

/** What each install state means on a status chip. */
const INSTALL_STATUSES: Record<RaspInstallState, RaspStatus> = {
  registered: 'ok',
  quarantined: 'warned',
  revoked: 'blocked',
};

/**
 * Whether a state is one the registry records.
 *
 * @param state - The state as the API spelled it.
 * @returns True for registered, quarantined and revoked.
 */
export const isRaspInstallState = (state: string): state is RaspInstallState =>
  (RASP_INSTALL_STATES as readonly string[]).includes(state);

/**
 * What an install's state means: registered is in good standing, quarantined a
 * warning and revoked refused. A state the registry does not record reads off.
 *
 * @param state - The install's state.
 * @returns The status chip to draw.
 */
export const raspInstallStatus = (state: string): RaspStatus =>
  isRaspInstallState(state) ? INSTALL_STATUSES[state] : 'off';

/**
 * Names an install state in the account's language; a state the registry does
 * not record reads as the API spelled it.
 *
 * @param state - The install's state.
 * @returns The label.
 */
export const raspInstallStateLabel = (state: string) =>
  isRaspInstallState(state) ? akMT(`rasp.installs.list.states.${state}`) : state;

/**
 * The colour a risk score is read in: red from 70, amber from 40, green below.
 *
 * @param score - The score, out of 100.
 * @returns The typography colour.
 */
export function raspRiskTone(score: number) {
  if (score >= HIGH_RISK_SCORE) {
    return 'error';
  }

  return score >= ELEVATED_RISK_SCORE ? 'warn' : 'success';
}
