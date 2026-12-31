import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';

/**
 * Whether the app's licence has run out. Any other refusal of the licence is
 * not an expiry and is not called one.
 *
 * @param overview - The app's overview.
 * @returns True once it has expired.
 */
export const isRaspLicenceExpired = ({ licence }: Pick<ApiRaspAppOverviewRow, 'licence'>) =>
  licence.operationVerdict === 'license_expired';

/** The parts of the product a protection may belong to, as the console names them. */
const MODULES = ['app_integrity', 'network_api', 'device_security'] as const;

/**
 * Names the part of the product a protection belongs to; one the console does
 * not know reads as rasp-api spells it.
 *
 * @param module - The module, e.g. `device_security`.
 * @returns Its name.
 */
export function raspModuleName(module: string) {
  const known = MODULES.find((name) => name === module);

  return known ? akMT(`rasp.apps.policyTab.responses.modules.${known}`) : module;
}
