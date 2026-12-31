import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import type { ApiRaspIntegrationRow } from '@irene/api/services/rasp';

import { IntegrationForm } from './integration-form';
import { SidePanel } from './side-panel';

/** Props for `EditPanel`. */
interface EditPanelProps {
  integration: ApiRaspIntegrationRow | undefined;
  onClose: () => void;
}

/**
 * The panel that edits an integration.
 *
 * @param props.integration - The integration as it was when Edit was pressed; closed without one.
 * @param props.onClose - Called when it is saved, or closed without saving.
 */
export const EditPanel = ({ integration, onClose }: Readonly<EditPanelProps>) => (
  <SidePanel
    isOpen={Boolean(integration)}
    title={
      integration?.kind === 'splunk'
        ? akMT('rasp.integrations.form.editSplunk')
        : akMT('rasp.integrations.form.editWebhook')
    }
    onClose={onClose}
  >
    {integration && (
      <IntegrationForm
        integration={integration}
        onClose={onClose}
        onSaved={() => {
          akNotify.success(akMT('rasp.integrations.done.saved'));
          onClose();
        }}
      />
    )}
  </SidePanel>
);
