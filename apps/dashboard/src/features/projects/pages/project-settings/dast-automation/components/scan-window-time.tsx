import { useEffect, useRef, useState, type ChangeEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface ScanWindowTimeProps {
  label: string;
  value: string;
  disabled?: boolean;
  onTimeTyped: (time: string) => void;
  onTimePicked: (time: string) => void;
  testId: string;
}

/**
 * One end of the scan window.
 *
 * A time typed character by character is saved after a pause. A time chosen in
 * the browser's own picker is held while the picker is open and saved once it
 * closes, so moving through the hours does not save each one in turn.
 *
 * @param props.label - Which end this is.
 * @param props.value - The time held, as `HH:MM`.
 * @param props.disabled - Whether the field is held while a save is in flight.
 * @param props.onTimeTyped - Called with the time typed into the field.
 * @param props.onTimePicked - Called with the time the picker closed on.
 * @param props.testId - Names which end this is, for the tests.
 */
export function ScanWindowTime({
  label,
  value,
  disabled,
  onTimeTyped,
  onTimePicked,
  testId,
}: Readonly<ScanWindowTimeProps>) {
  const timeField = useRef<HTMLInputElement>(null);
  const openPicker = useRef<AbortController | null>(null);
  const [pickedTime, setPickedTime] = useState<string | null>(null);

  // The listeners of an open picker are dropped with the field.
  useEffect(() => () => openPicker.current?.abort(), []);

  const showPicker = () => {
    const input = timeField.current;

    if (!input) {
      return;
    }

    openPicker.current?.abort();

    const session = new AbortController();

    openPicker.current = session;

    // The change event fires when the picker closes on a time, where the input
    // event fires on every time moved through inside it.
    input.addEventListener(
      'change',
      () => {
        session.abort();
        setPickedTime(null);
        onTimePicked(input.value);
      },
      { signal: session.signal }
    );

    // A dismissed picker leaves the time as it was, so there is nothing to save.
    input.addEventListener(
      'cancel',
      () => {
        session.abort();
        setPickedTime(null);
      },
      { signal: session.signal }
    );

    input.showPicker();
  };

  const handleTimeInput = (event: ChangeEvent<HTMLInputElement>) => {
    const time = event.target.value;

    // The field is controlled, so a time moved through in the picker is held
    // here to keep it on screen until the picker closes on one.
    if (openPicker.current && !openPicker.current.signal.aborted) {
      setPickedTime(time);

      return;
    }

    onTimeTyped(time);
  };

  return (
    <div className="flex flex-col gap-1.75">
      <AkTypography fontWeight="medium">{label}</AkTypography>

      <AkInput
        ref={timeField}
        type="time"
        value={pickedTime ?? value}
        disabled={disabled}
        aria-label={label}
        wrapperClassName={cn(
          'w-fit **:data-[slot=input-field]:h-8.75',
          disabled &&
            `
              cursor-not-allowed
              [&_button:disabled]:text-foreground-muted
              [&_input:disabled]:text-foreground-muted
              [&_svg]:text-foreground-muted
            `
        )}
        // The browser's own picker control is replaced by the one in the adornment.
        className="w-30 [&::-webkit-calendar-picker-indicator]:hidden"
        leftAdornment={
          <span className="flex items-center gap-2 pl-1">
            <AkIcon name="material-symbols:schedule" size="small" />

            <AkDivider direction="vertical" className="h-8.75 border-border-strong" />
          </span>
        }
        rightAdornment={
          <span className="flex items-center gap-2 pr-1">
            <AkDivider direction="vertical" className="h-8.75 border-border-strong" />

            <AkIconButton
              size="small"
              disabled={disabled}
              aria-label={akMT('dastAutomation.scanWindowOpenTimePicker')}
              onClick={showPicker}
              data-test-dast-automation-scan-window-picker={testId}
            >
              <AkIcon name="mi:select" size="small" />
            </AkIconButton>
          </span>
        }
        onChange={handleTimeInput}
        data-test-dast-automation-scan-window={testId}
      />
    </div>
  );
}
