import { useState } from 'react';

import { akMT } from '@irene/translations/intl';

import { IntegrationForm } from './integration-form';
import { SecretView } from './secret-view';
import { SidePanel } from './side-panel';

/** A webhook just added, and its signing secret. */
interface AddedWebhook {
  id: string;
  secret: string;
}

/**
 * The panel that adds a webhook, and then shows its signing secret once.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.onClose - Called when it is done, or closed without adding.
 */
export function WebhookAdd({
  isOpen,
  onClose,
}: Readonly<{ isOpen: boolean; onClose: () => void }>) {
  const [added, setAdded] = useState<AddedWebhook>();

  const close = () => {
    setAdded(undefined);
    onClose();
  };

  return (
    <SidePanel
      isOpen={isOpen}
      title={
        added ? akMT('rasp.integrations.secret.title') : akMT('rasp.integrations.form.addWebhook')
      }
      isKept={Boolean(added)}
      onClose={close}
    >
      {added ? (
        <SecretView integrationId={added.id} secret={added.secret} canTest onDone={close} />
      ) : (
        <IntegrationForm
          onClose={close}
          onSaved={({ id }, secret = '') => setAdded({ id, secret })}
        />
      )}
    </SidePanel>
  );
}
