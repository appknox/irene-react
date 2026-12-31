import { useId } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppSettings, RaspProtectedVia } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';

import { useAppSetting } from '../use-app-setting';

/** What each way is called, and what it asks of the customer. */
const WAYS = [
  {
    via: 'wrapper',
    name: () => akMT('rasp.apps.settings.via.wrapper'),
    hint: () => akMT('rasp.apps.settings.via.wrapperHint'),
  },
  {
    via: 'sdk',
    name: () => akMT('rasp.apps.settings.via.sdk'),
    hint: () => akMT('rasp.apps.settings.via.sdkHint'),
  },
] as const;

/** Props for `ProtectedVia`. */
interface ProtectedViaProps {
  appId: string;
  settings: ApiRaspAppSettings;
  path: string | undefined;
  canChange: boolean;
}

/** What the app's builds say while nobody chose; nothing before its first one. */
const builtVia = (path: string | undefined): RaspProtectedVia | null => {
  if (path === 'wrapped') {
    return 'wrapper';
  }

  return path === 'sdk' ? 'sdk' : null;
};

/**
 * The choice between the wrapper and the SDK for an app's next build.
 *
 * @param props.appId - The app.
 * @param props.settings - Its settings.
 * @param props.path - What its builds say it is protected by.
 * @param props.canChange - Whether the member may choose.
 */
export function ProtectedVia({ appId, settings, path, canChange }: Readonly<ProtectedViaProps>) {
  const id = useId();

  const { value, isSaving, save } = useAppSetting(
    appId,
    'protectedVia',
    settings.protectedVia ?? builtVia(path),
    (via) =>
      via === 'sdk'
        ? akMT('rasp.apps.settings.via.toSdk')
        : akMT('rasp.apps.settings.via.toWrapper')
  );

  return (
    <RaspPanel title={akMT('rasp.apps.settings.via.title')}>
      <RaspPanelBody>
        <AkRadioGroup
          aria-label={akMT('rasp.apps.settings.via.title')}
          value={value ?? ''}
          disabled={!canChange || isSaving}
          onValueChange={(next) => save(next === 'sdk' ? 'sdk' : 'wrapper')}
          className="grid items-stretch gap-3 sm:grid-cols-2"
        >
          {WAYS.map(({ via, name, hint }) => (
            <label
              key={via}
              htmlFor={`${id}-${via}`}
              className="
                flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4
                has-data-disabled:cursor-default
                has-data-[state=checked]:border-primary
              "
            >
              <AkRadio
                id={`${id}-${via}`}
                value={via}
                aria-labelledby={`${id}-${via}-name`}
                aria-describedby={`${id}-${via}-hint`}
              />

              <span className="flex min-w-0 flex-col gap-1">
                <AkTypography tag="span" id={`${id}-${via}-name`} variant="subtitle2">
                  {name()}
                </AkTypography>

                <AkTypography
                  tag="span"
                  id={`${id}-${via}-hint`}
                  variant="body2"
                  color="textSecondary"
                >
                  {hint()}
                </AkTypography>
              </span>
            </label>
          ))}
        </AkRadioGroup>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.apps.settings.via.stays')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
