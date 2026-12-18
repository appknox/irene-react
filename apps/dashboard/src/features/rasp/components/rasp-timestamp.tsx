import dayjs from 'dayjs';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { formatRelativeTime } from '@/utils/relative-time';

/**
 * A moment in the account's zone, with how long ago it was beneath it; the
 * exact ISO value is on its title, so it can be copied. A moment the API did
 * not record reads as a dash.
 *
 * @param props.iso - The moment, as the API reports it.
 * @param props.withRelative - Adds "3 days ago" under the date.
 */
export function RaspTimestamp({
  iso,
  withRelative = true,
}: Readonly<{ iso: string | null | undefined; withRelative?: boolean }>) {
  const moment = dayjs(iso ?? '');

  if (!iso || !moment.isValid()) {
    return (
      <AkTypography tag="span" variant="body2" color="textSecondary" data-test-rasp-timestamp>
        {akMT('rasp.common.none')}
      </AkTypography>
    );
  }

  return (
    <span className="inline-flex flex-col" title={iso} data-test-rasp-timestamp>
      <AkTypography tag="span" variant="body2">
        {moment.format('D MMM YYYY, HH:mm')}
      </AkTypography>

      {withRelative && (
        <AkTypography tag="span" variant="body2" color="textSecondary">
          {formatRelativeTime(iso)}
        </AkTypography>
      )}
    </span>
  );
}
