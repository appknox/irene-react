import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { AkNotificationBannerMessage } from '@irene/ui/ak-notification-banner';

import type {
  ApiPrivacyScanRequest,
  ApiPrivacySettingsScanRequest,
} from '@irene/api/services/privacy';

/** One thing the reader is told about the findings, above everything else. */
export type PrivacyNote = AkNotificationBannerMessage;

/** The scan states that mean the findings cover the binary but not the network traffic. */
const PARTIAL = ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS;

interface NoteInputs {
  piiRequest?: ApiPrivacySettingsScanRequest | ApiPrivacyScanRequest;
  geoRequest?: ApiPrivacySettingsScanRequest | ApiPrivacyScanRequest;
  isPiiUnread: boolean;
  isGeoUnread: boolean;
}

/**
 * Whether a scan was run under settings that have since changed.
 *
 * @param request - The scan, which says so only for the two that read settings.
 * @returns Whether its findings answer settings that no longer apply.
 */
const isOutdated = (request?: ApiPrivacySettingsScanRequest | ApiPrivacyScanRequest) =>
  (request as ApiPrivacySettingsScanRequest | undefined)?.settings_outdated === true;

/**
 * What the reader is told about these findings before reading them.
 *
 * The order is irene's: what is now wrong with the findings first, then what is
 * missing from them, then what has been added since the reader last looked.
 *
 * @param inputs - The two scans that read settings, and what has changed since the last visit.
 * @returns The notes to show, in the order they are shown.
 */
export function buildPrivacyNotes({
  piiRequest,
  geoRequest,
  isPiiUnread,
  isGeoUnread,
}: NoteInputs): PrivacyNote[] {
  const notes: PrivacyNote[] = [];

  const warning = { icon: 'material-symbols:error' as const, color: 'warning' as const };
  const alert = { icon: 'material-symbols:warning' as const, color: 'error' as const };
  const done = { icon: 'material-symbols:check-circle' as const, color: 'success' as const };

  if (isOutdated(geoRequest)) {
    notes.push({
      id: 'geo-settings',
      ...warning,
      message: akMT('privacyModule.checkServerLocation'),
    });
  }

  if (isOutdated(piiRequest)) {
    notes.push({ id: 'pii-settings', ...warning, message: akMT('privacyModule.checkPii') });
  }

  if (piiRequest?.status === PARTIAL) {
    notes.push({ id: 'api-scan', ...alert, message: akMT('privacyModule.completeApiScanNote') });
  }

  /* A partial server-location scan is only worth reporting once personal data has settled. */
  const isPiiSettled =
    piiRequest?.status !== ENUMS.PM_PII_STATUS.PENDING &&
    piiRequest?.status !== ENUMS.PM_PII_STATUS.FAILED;

  if (geoRequest?.status === PARTIAL && isPiiSettled) {
    notes.push({ id: 'dast-scan', ...alert, message: akMT('privacyModule.completeDastScanNote') });
  }

  if (isPiiUnread) {
    notes.push({ id: 'pii-updated', ...done, message: akMT('privacyModule.piiUpdatedNote') });
  }

  if (isGeoUnread) {
    notes.push({ id: 'geo-updated', ...done, message: akMT('privacyModule.geoUpdatedNote') });
  }

  return notes;
}
