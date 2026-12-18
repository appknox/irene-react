import { useEffect, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';

/** Props for `RaspFreshness`; a `RaspFreshnessState` is one. */
interface RaspFreshnessProps {
  updatedAt: number;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

/** How often the "Updated N s ago" line is recounted. */
const TICK_MS = 1000;

/**
 * The current time, moving on every second, so a line that counts from a past
 * moment keeps counting while nothing else on the page changes.
 *
 * @returns Epoch milliseconds, as of the last tick.
 */
function useNow() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);

    return () => window.clearInterval(timer);
  }, []);

  return now;
}

/**
 * Says how long ago, in seconds below a minute and minutes after.
 *
 * @param updatedAt - When the data arrived; 0 before any did.
 * @param now - The moment to count to.
 * @returns The line to show.
 */
function updatedText(updatedAt: number, now: number) {
  if (updatedAt === 0) {
    return akMT('rasp.common.notUpdatedYet');
  }

  const seconds = Math.max(0, Math.floor((now - updatedAt) / 1000));

  return seconds < 60
    ? akMT('rasp.common.updatedSecondsAgo', { seconds })
    : akMT('rasp.common.updatedMinutesAgo', { minutes: Math.floor(seconds / 60) });
}

/**
 * The freshness of a data section: a live mark, how long ago its data arrived
 * ("Live · Updated 12 s ago", counting every second), and a control that reads
 * it again.
 *
 * Shown only on the data sections the design names (Apps, Threats, Installs,
 * Integrations); `RaspSectionHeader` renders it when given `freshness`. The
 * count is not announced as it ticks, which would interrupt a screen reader
 * every second; it is read when reached.
 *
 * @param props.updatedAt - When the oldest data on screen arrived, in epoch ms; 0 before any did.
 * @param props.isRefreshing - Whether it is being read again, which disables the control.
 * @param props.onRefresh - Reads it again. Without it, no control is shown.
 */
export function RaspFreshness({
  updatedAt,
  isRefreshing = false,
  onRefresh,
}: Readonly<RaspFreshnessProps>) {
  const now = useNow();

  return (
    <div className="flex items-center gap-2" data-test-rasp-freshness>
      <span role="status" aria-live="off" className="inline-flex items-center gap-2">
        <span aria-hidden className="size-2 rounded-full bg-success" />

        <AkTypography tag="span" variant="body2" fontWeight="medium" color="textPrimary">
          {akMT('rasp.common.live')}
        </AkTypography>

        <AkTypography
          tag="span"
          variant="body2"
          color="textSecondary"
          data-test-rasp-freshness-updated
        >
          {updatedText(updatedAt, now)}
        </AkTypography>
      </span>

      {onRefresh && (
        <AkIconButton
          aria-label={akMT('rasp.common.refreshNow')}
          title={akMT('rasp.common.refreshNow')}
          disabled={isRefreshing}
          onClick={onRefresh}
          data-test-rasp-freshness-refresh
        >
          <AkIcon
            name="material-symbols:refresh"
            className={isRefreshing ? 'size-5 animate-spin' : 'size-5'}
          />
        </AkIconButton>
      )}
    </div>
  );
}
