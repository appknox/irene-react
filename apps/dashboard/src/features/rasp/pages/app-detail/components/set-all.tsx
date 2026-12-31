import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import type { ApiRaspResponseChange } from '@irene/api/services/rasp';

import { RASP_RESPONSES } from '../policy-draft';

/**
 * Drafts one response for every protection, also those a filter hides.
 *
 * @param props.onChoose - Called with the response.
 */
export function SetAll({
  onChoose,
}: Readonly<{ onChoose: (response: ApiRaspResponseChange['response']) => void }>) {
  return (
    <AkMenu>
      <AkMenuTrigger asChild>
        <AkButton variant="outlined" color="neutral">
          {akMT('rasp.apps.policyTab.responses.setAll')}
        </AkButton>
      </AkMenuTrigger>

      <AkMenuContent>
        {RASP_RESPONSES.map((response) => (
          <AkMenuItem key={response} onSelect={() => onChoose(response)}>
            {akMT(`rasp.apps.policyTab.responses.names.${response}`)}
          </AkMenuItem>
        ))}
      </AkMenuContent>
    </AkMenu>
  );
}
