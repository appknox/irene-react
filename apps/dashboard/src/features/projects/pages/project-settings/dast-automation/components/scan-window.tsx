import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import {
  DastAutomationService,
  type ApiScanWindowPreference,
  type ApiScanWindowType,
} from '@irene/api/services/dast-automation';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  buildScanWindow,
  removeScanWindowSeconds,
  TIME_SAVE_DEBOUNCE_MS,
} from '@/features/projects/pages/project-settings/dast-automation/utils/scan-window';

import { scanWindowOptions } from '@/features/projects/queries/dast-automation';

import { ScanWindowSkeleton } from './scan-window-skeleton';
import { ScanWindowTime } from './scan-window-time';
import { TimezoneSelect } from './timezone-select';

interface ScanWindowProps {
  profileId: number | string;
}

/**
 * The hours of the day a scheduled scan is allowed to start in.
 *
 * Every change saves on its own, so the window is never left half set. A typed
 * time waits out a pause before it saves, because each keystroke in a time
 * field is a change of its own.
 *
 * @param props.profileId - The project's active profile, which the window is stored against.
 */
export function ScanWindow({ profileId }: Readonly<ScanWindowProps>) {
  const {
    data: preference,
    isPending,
    refetch: reloadScanWindow,
  } = useQuery(scanWindowOptions(profileId, true));

  const [unsavedScanWindow, setUnsavedScanWindow] = useState<ApiScanWindowPreference | null>(null);
  const typingPauseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanWindow = unsavedScanWindow ?? preference ?? null;

  const saveScanWindow = useMutation({
    mutationFn: (scanWindow: ApiScanWindowPreference) =>
      DastAutomationService.updateScanWindowPreference(profileId, {
        ...scanWindow,

        scan_window_start_at:
          scanWindow.scan_window_start_at === null
            ? null
            : removeScanWindowSeconds(scanWindow.scan_window_start_at),

        scan_window_end_before:
          scanWindow.scan_window_end_before === null
            ? null
            : removeScanWindowSeconds(scanWindow.scan_window_end_before),
      }),
    onSuccess: () => {
      akNotify.success(akMT('dastAutomation.scanWindowUpdated'));
      void reloadScanWindow();
    },
    onError: (error) => {
      setUnsavedScanWindow(null);
      akNotify.error(getApiErrorMessage(error) ?? akMT('somethingWentWrong'));
    },
  });

  // The debounce is cleared on unmount, so a save never fires into a gone screen.
  useEffect(
    () => () => {
      if (typingPauseTimer.current !== null) {
        clearTimeout(typingPauseTimer.current);
      }
    },
    []
  );

  const onPreferenceSave = (scanWindow: ApiScanWindowPreference) => {
    setUnsavedScanWindow(scanWindow);
    saveScanWindow.mutate(scanWindow);
  };

  const saveAfterTypingStops = (scanWindow: ApiScanWindowPreference) => {
    setUnsavedScanWindow(scanWindow);

    if (typingPauseTimer.current !== null) {
      clearTimeout(typingPauseTimer.current);
    }

    typingPauseTimer.current = setTimeout(
      () => saveScanWindow.mutate(scanWindow),
      TIME_SAVE_DEBOUNCE_MS
    );
  };

  if (isPending) {
    return <ScanWindowSkeleton />;
  }

  if (scanWindow === null) {
    return null;
  }

  return (
    <div className="flex w-full items-start gap-7" data-test-dast-automation-scan-window-root>
      <div className="flex flex-col gap-1.75">
        <div className="flex items-center gap-1">
          <AkTypography fontWeight="medium">{akMT('dastAutomation.scanWindow')}</AkTypography>

          <AkTooltip arrow className="w-80" title={akMT('dastAutomation.scanWindowInfo')}>
            <AkIcon
              name="material-symbols:info"
              className="size-4 text-foreground-muted"
              aria-hidden="true"
            />
          </AkTooltip>
        </div>

        <AkSelect
          value={scanWindow.scan_window_type}
          disabled={saveScanWindow.isPending}
          onValueChange={(next) =>
            onPreferenceSave(buildScanWindow(scanWindow, next as ApiScanWindowType))
          }
        >
          <AkSelectTrigger
            className="
              w-45
              data-[size=default]:h-8.75
              disabled:border-neutral-100 disabled:bg-neutral-100 disabled:text-foreground-muted
              disabled:opacity-100
            "
            data-test-dast-automation-scan-window-type
          >
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent>
            <AkSelectItem value="anytime">{akMT('dastAutomation.scanWindowAnytime')}</AkSelectItem>

            <AkSelectItem value="specific_time">
              {akMT('dastAutomation.scanWindowSpecificTime')}
            </AkSelectItem>
          </AkSelectContent>
        </AkSelect>
      </div>

      {scanWindow.scan_window_type === 'specific_time' && (
        <div className="flex items-start gap-7">
          <ScanWindowTime
            testId="start"
            label={akMT('dastAutomation.scanWindowStartAt')}
            value={scanWindow.scan_window_start_at ?? ''}
            disabled={saveScanWindow.isPending}
            onTimeTyped={(time) =>
              saveAfterTypingStops({ ...scanWindow, scan_window_start_at: time })
            }
            onTimePicked={(time) => onPreferenceSave({ ...scanWindow, scan_window_start_at: time })}
          />

          <ScanWindowTime
            testId="end"
            label={akMT('dastAutomation.scanWindowEndBefore')}
            value={scanWindow.scan_window_end_before ?? ''}
            disabled={saveScanWindow.isPending}
            onTimeTyped={(time) =>
              saveAfterTypingStops({ ...scanWindow, scan_window_end_before: time })
            }
            onTimePicked={(time) =>
              onPreferenceSave({ ...scanWindow, scan_window_end_before: time })
            }
          />

          <TimezoneSelect
            value={scanWindow.scan_window_timezone}
            disabled={saveScanWindow.isPending}
            onChange={(timezone) =>
              onPreferenceSave({ ...scanWindow, scan_window_timezone: timezone })
            }
          />
        </div>
      )}
    </div>
  );
}
