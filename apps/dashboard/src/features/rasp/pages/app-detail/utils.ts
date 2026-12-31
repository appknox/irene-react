import type { ApiRaspAppOverviewRow } from '@irene/api/services/rasp';

/**
 * Whether the app's licence has run out. Any other refusal of the licence is
 * not an expiry and is not called one.
 *
 * @param overview - The app's overview.
 * @returns True once it has expired.
 */
export const isRaspLicenceExpired = ({ licence }: Pick<ApiRaspAppOverviewRow, 'licence'>) =>
  licence.operationVerdict === 'license_expired';
