import { useId } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkLabel } from '@irene/ui/ak-label';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppSettings } from '@irene/api/services/rasp';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';

import { useAppSetting } from '../use-app-setting';

/** Props for `TelemetrySwitch`. */
interface TelemetrySwitchProps {
  appId: string;
  name: 'sendEvents' | 'sampleVpn';
  isOn: boolean;
  label: string;
  hint: string;
  isDisabled: boolean;
}

/** One switch, with what it does beside it. */
function TelemetrySwitch({
  appId,
  name,
  isOn,
  label,
  hint,
  isDisabled,
}: Readonly<TelemetrySwitchProps>) {
  const id = useId();

  const { value, isSaving, save } = useAppSetting(appId, name, isOn, () =>
    akMT('rasp.apps.settings.saved')
  );

  return (
    <li className="flex items-center justify-between gap-6 p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <AkLabel htmlFor={id}>{label}</AkLabel>

        <AkTypography id={`${id}-hint`} variant="body2" color="textSecondary">
          {hint}
        </AkTypography>
      </div>

      <AkToggle
        id={id}
        aria-describedby={`${id}-hint`}
        checked={value}
        disabled={isDisabled || isSaving}
        onCheckedChange={save}
      />
    </li>
  );
}

/** Props for `Telemetry`. */
interface TelemetryProps {
  appId: string;
  settings: ApiRaspAppSettings;
  canChange: boolean;
}

/**
 * What is kept of an app's detections. Sampling thins out what is kept, so it
 * cannot be moved while nothing is.
 *
 * @param props.appId - The app.
 * @param props.settings - Its settings.
 * @param props.canChange - Whether the member may change them.
 */
export const Telemetry = ({ appId, settings, canChange }: Readonly<TelemetryProps>) => (
  <RaspPanel title={akMT('rasp.apps.settings.telemetry.title')}>
    <ul className="divide-y divide-border">
      <TelemetrySwitch
        appId={appId}
        name="sendEvents"
        isOn={settings.sendEvents}
        label={akMT('rasp.apps.settings.telemetry.sendEvents')}
        hint={akMT('rasp.apps.settings.telemetry.sendEventsHint')}
        isDisabled={!canChange}
      />

      <TelemetrySwitch
        appId={appId}
        name="sampleVpn"
        isOn={settings.sampleVpn}
        label={akMT('rasp.apps.settings.telemetry.sampleVpn')}
        hint={akMT('rasp.apps.settings.telemetry.sampleVpnHint')}
        isDisabled={!canChange || !settings.sendEvents}
      />
    </ul>
  </RaspPanel>
);
