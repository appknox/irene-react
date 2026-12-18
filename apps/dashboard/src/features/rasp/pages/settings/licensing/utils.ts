import dayjs from 'dayjs';

import { akMT } from '@irene/translations/intl';
import type { ApiRaspLicenceGrantRequest, ApiRaspLicenceRow } from '@irene/api/services/rasp';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** The platforms a grant may name, as the grant route's pattern allows them. */
export const LICENCE_PLATFORMS = ['android', 'ios', '*'] as const;

/**
 * The reasons the licence verdict refuses with, as the wire names them; a
 * refused wrap or telemetry batch carries one verbatim.
 */
export const LICENCE_REFUSAL_REASONS = [
  'license_revoked',
  'license_expired',
  'license_platform',
  'license_no_entitlement',
] as const;

/** How far ahead an entitlement's end counts as ending soon. */
const ENDING_SOON_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The state an entitlement is really in. */
export type LicenceState = 'active' | 'expired' | 'revoked';

/**
 * The state an entitlement is really in. Revocation is a state the row
 * carries; expiry is a date, so a row past its end still says `active` and
 * the page derives what the verdict would say. A row ending exactly now is
 * expired: the verdict serves a row only while its end is still ahead.
 *
 * @param row - The entitlement.
 * @param now - The clock the page renders with.
 * @returns Its state.
 */
export function licenceStateOf(
  row: Pick<ApiRaspLicenceRow, 'state' | 'endsAt'>,
  now = new Date()
): LicenceState {
  if (row.state === 'revoked') {
    return 'revoked';
  }

  const ends = row.endsAt ? Date.parse(row.endsAt) : Number.NaN;

  return !Number.isNaN(ends) && ends <= now.getTime() ? 'expired' : 'active';
}

/**
 * The chip an entitlement's state draws: active is green, expired and revoked
 * red, never a silent green for either.
 *
 * @param state - The state.
 * @returns What the chip means.
 */
export const licenceStateStatus = (state: LicenceState): RaspStatus =>
  state === 'active' ? 'ok' : 'blocked';

/**
 * Counts the ledger for the page's key figures: what is active, what of it
 * ends within 30 days, and what is expired or revoked.
 *
 * @param rows - The entitlements.
 * @param now - The clock the page renders with.
 * @returns The active rows, those of them ending soon, and the lapsed rows.
 */
export function tallyLicences(rows: readonly ApiRaspLicenceRow[], now = new Date()) {
  const active = rows.filter((row) => licenceStateOf(row, now) === 'active');
  const horizon = now.getTime() + ENDING_SOON_DAYS * DAY_MS;

  return {
    active,
    endingSoon: active.filter((row) => row.endsAt && Date.parse(row.endsAt) <= horizon),
    lapsed: rows.length - active.length,
  };
}

/** The grant form's fields, as typed. */
export interface LicenceGrantForm {
  account: string;
  appId: string;
  platform: string;
  bundle: string;
  endsOn: string;
}

/**
 * The body the grant route reads, from the form. The account is the one field
 * a grant must name; a blank app is every app (`*`), and the end date is the
 * last covered day, so it is sent as the end of that day.
 *
 * @param form - The form's fields.
 * @returns The body, or null when no account is named.
 */
export function buildLicenceGrant(
  form: Readonly<LicenceGrantForm>
): ApiRaspLicenceGrantRequest | null {
  const account = form.account.trim();

  if (!account) {
    return null;
  }

  const endsOn = form.endsOn.trim();

  return {
    account,
    appId: form.appId.trim() || '*',
    platform: LICENCE_PLATFORMS.some((platform) => platform === form.platform)
      ? form.platform
      : '*',
    bundle: form.bundle.trim(),
    endsAt: endsOn ? `${endsOn}T23:59:59Z` : null,
  };
}

/**
 * Formats a ledger day, e.g. `31 Aug 2027`. Only the date part of the instant
 * is read, so a last covered day ending at 23:59:59 UTC reads as that day in
 * every zone.
 *
 * @param iso - The instant, as the ledger reports it.
 * @returns The day, or a dash when none is recorded.
 */
export const formatLedgerDay = (iso: string | null | undefined) =>
  iso ? dayjs(iso.slice(0, 10)).format('D MMM YYYY') : akMT('rasp.common.none');
