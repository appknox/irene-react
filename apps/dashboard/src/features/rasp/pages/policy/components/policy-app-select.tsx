import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkLabel } from '@irene/ui/ak-label';
import type { ApiRaspAppRow } from '@irene/api/services/rasp';

/** Props for `RaspPolicyAppSelect`. */
interface RaspPolicyAppSelectProps {
  id: string;
  apps: ApiRaspAppRow[];
  appId: string;
  onChange: (appId: string) => void;
}

/**
 * Chooses the app a Policy tab works on, each named with its platform.
 *
 * @param props.id - The id the label points at, unique on the page.
 * @param props.apps - The enrolled apps.
 * @param props.appId - The app chosen.
 * @param props.onChange - Called with the app chosen next.
 */
export function RaspPolicyAppSelect({
  id,
  apps,
  appId,
  onChange,
}: Readonly<RaspPolicyAppSelectProps>) {
  /* rasp-api addresses an app by its id alone, so an id enrolled twice is one choice. */
  const choices = [...new Map(apps.map((app) => [app.appId, app])).values()];

  return (
    <div className="flex w-80 flex-col gap-1">
      <AkLabel id={id} size="small">
        {akMT('rasp.policy.app')}
      </AkLabel>

      <AkSelect value={appId} onValueChange={onChange}>
        <AkSelectTrigger aria-labelledby={id} className="h-9 w-full" data-test-rasp-policy-app>
          <AkSelectValue placeholder={akMT('rasp.policy.noApp')} />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          {choices.map((app) => (
            <AkSelectItem key={app.appId} value={app.appId}>
              {akMT('rasp.policy.appOption', { appId: app.appId, platform: app.platform })}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
