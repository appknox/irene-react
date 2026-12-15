/** Where the privacy screens live, which stays the other app's address. */
export const PRIVACY_MODULE_PATH = '/dashboard/privacy-module';

/**
 * The address of one app's privacy findings.
 *
 * @param privacyProjectId - The privacy project the findings belong to.
 * @param tab - Which set of findings, trackers by default.
 * @returns The path, which is the same in both apps.
 */
export const privacyAppDetailsPath = (privacyProjectId: number | string, tab = 'trackers') =>
  `${PRIVACY_MODULE_PATH}/${privacyProjectId}/${tab}`;
