import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspResponseChange } from '@irene/api/services/rasp';

import { SidePanel } from '@/features/rasp/pages/integrations/components/side-panel';

import { RASP_RESPONSES, type RaspDraftedResponse } from '../policy-draft';
import { ChoiceCards } from './choice-cards';

/** Props for `ResponseDrawer`. */
interface ResponseDrawerProps {
  row: RaspDraftedResponse | undefined;
  onChange: (change: ApiRaspResponseChange) => void;
  onClose: () => void;
}

/** What the drawer holds of the protection that is open. */
function ResponseForm({
  row,
  onChange,
}: Readonly<{ row: RaspDraftedResponse; onChange: ResponseDrawerProps['onChange'] }>) {
  const hasScreens = row.screens.length > 0;

  return (
    <AkDrawerBody className="flex flex-col gap-6">
      <AkTypography variant="body2" color="textSecondary">
        {row.description}
      </AkTypography>

      <div className="flex flex-col gap-3">
        <AkTypography tag="h3" variant="subtitle2">
          {akMT('rasp.apps.policyTab.drawer.response')}
        </AkTypography>

        <ChoiceCards
          label={akMT('rasp.apps.policyTab.drawer.response')}
          value={row.response === 'built_in' ? null : row.response}
          choices={RASP_RESPONSES.map((value) => ({
            value,
            name: akMT(`rasp.apps.policyTab.responses.names.${value}`),
            hint: akMT(`rasp.apps.policyTab.drawer.hints.${value}`),
          }))}
          onChange={(response) => onChange({ response })}
        />
      </div>

      {row.response === 'soft_block' && (
        <div className="flex flex-col gap-3">
          <AkTypography tag="h3" variant="subtitle2">
            {akMT('rasp.apps.policyTab.drawer.whenItFires')}
          </AkTypography>

          <ChoiceCards
            label={akMT('rasp.apps.policyTab.drawer.whenItFires')}
            value={row.softBlockAction}
            choices={[
              { value: 'warn', name: akMT('rasp.apps.policyTab.drawer.warn') },
              {
                value: 'restrict',
                name: akMT('rasp.apps.policyTab.drawer.restrict'),
                hint: hasScreens ? undefined : akMT('rasp.apps.policyTab.drawer.restrictHint'),
                isDisabled: !hasScreens,
              },
            ]}
            onChange={(softBlockAction) => onChange({ response: 'soft_block', softBlockAction })}
          />
        </div>
      )}

      <div className="flex flex-col gap-1">
        <AkTypography tag="h3" variant="subtitle2">
          {akMT('rasp.apps.policyTab.drawer.appliesTo')}
        </AkTypography>

        <AkTypography variant="body2" className="wrap-break-word">
          {hasScreens
            ? akMT('rasp.apps.policyTab.drawer.selected', {
                count: row.screens.length,
                names: row.screens.join(', '),
              })
            : akMT('rasp.apps.policyTab.responses.allScreens')}
        </AkTypography>
      </div>
    </AkDrawerBody>
  );
}

/**
 * What one protection detects and does. A choice goes into the draft at once,
 * so closing the drawer keeps it.
 *
 * @param props.row - The protection that is open, if any.
 * @param props.onChange - Drafts its response.
 * @param props.onClose - Closes the drawer.
 */
export function ResponseDrawer({ row, onChange, onClose }: Readonly<ResponseDrawerProps>) {
  return (
    <SidePanel isOpen={row !== undefined} title={row?.name ?? ''} onClose={onClose}>
      {row && <ResponseForm row={row} onChange={onChange} />}

      <AkDrawerFooter>
        <AkButton onClick={onClose}>{akMT('rasp.apps.policyTab.drawer.done')}</AkButton>
      </AkDrawerFooter>
    </SidePanel>
  );
}
