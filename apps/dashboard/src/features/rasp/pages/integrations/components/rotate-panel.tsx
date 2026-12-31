import { useMutation } from '@tanstack/react-query';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { integrationName } from '../utils';
import { Question } from './question';
import { SecretView } from './secret-view';
import { SidePanel } from './side-panel';

/** Props for `RotatePanel`. */
interface RotatePanelProps {
  isOpen: boolean;
  webhook: ApiRaspIntegrationRow;
  onClose: () => void;
}

/**
 * The panel that gives a webhook a new signing secret: it asks first, then
 * shows the secret once.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.webhook - The webhook.
 * @param props.onClose - Called when it is done, or closed without rotating.
 */
export function RotatePanel({ isOpen, webhook, onClose }: Readonly<RotatePanelProps>) {
  const organizationId = useRaspOrganizationId();

  const rotate = useMutation({
    mutationFn: () => RaspService.rotateIntegrationSecret(organizationId, webhook.id),
    gcTime: 0,
  });

  const close = () => {
    rotate.reset();
    onClose();
  };

  return (
    <SidePanel
      isOpen={isOpen}
      title={akMT('rasp.integrations.rotateQuestion.title')}
      isKept={rotate.isPending || rotate.isSuccess}
      onClose={close}
    >
      {rotate.data ? (
        <SecretView
          integrationId={webhook.id}
          secret={rotate.data.secret}
          canTest={webhook.status !== 'paused'}
          onDone={close}
        />
      ) : (
        <Question
          text={akMT('rasp.integrations.rotateQuestion.text', { name: integrationName(webhook) })}
          confirmText={akMT('rasp.integrations.rotateQuestion.confirm')}
          isWorking={rotate.isPending}
          error={rotate.isError ? raspRefusalText(rotate.error) : undefined}
          onConfirm={() => rotate.mutate()}
          onCancel={close}
        />
      )}
    </SidePanel>
  );
}
