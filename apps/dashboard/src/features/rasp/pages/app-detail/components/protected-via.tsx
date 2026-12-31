import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppSettings, RaspProtectedVia } from '@irene/api/services/rasp';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';

import { useAppSetting } from '../use-app-setting';
import { ChoiceCards } from './choice-cards';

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
        <ChoiceCards
          label={akMT('rasp.apps.settings.via.title')}
          value={value}
          choices={[
            {
              value: 'wrapper',
              name: akMT('rasp.apps.settings.via.wrapper'),
              hint: akMT('rasp.apps.settings.via.wrapperHint'),
            },
            {
              value: 'sdk',
              name: akMT('rasp.apps.settings.via.sdk'),
              hint: akMT('rasp.apps.settings.via.sdkHint'),
            },
          ]}
          isDisabled={!canChange || isSaving}
          className="sm:grid-cols-2"
          onChange={save}
        />

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.apps.settings.via.stays')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
