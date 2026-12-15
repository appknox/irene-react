import { akMT } from '@irene/translations/intl';
import { AkNotificationBanner } from '@irene/ui/ak-notification-banner';

import type { PrivacyNote } from '../utils/scan-notes';

interface DetailsNotesProps {
  notes: PrivacyNote[];
  onDismiss: () => void;
}

/**
 * The notification banner above one app's findings.
 *
 * It renders outside the page's gutters and sticks to the top, since it
 * qualifies every finding below it: results from settings that have since
 * changed, or a scan that covered only part of the app. The negative `top`
 * offsets the host's 7px padding, which a sticky element would otherwise pin
 * against.
 *
 * @param props.notes - The notes to render, in order.
 * @param props.onDismiss - Called to hide the banner for this visit.
 */
export function DetailsNotes({ notes, onDismiss }: Readonly<DetailsNotesProps>) {
  if (notes.length === 0) {
    return null;
  }

  return (
    <AkNotificationBanner
      messages={notes}
      onClose={onDismiss}
      closeLabel={akMT('close')}
      previousLabel={akMT('previous')}
      nextLabel={akMT('next')}
      className="sticky -top-1.75 z-20 mb-1.75"
      data-test-privacy-notes
    />
  );
}
