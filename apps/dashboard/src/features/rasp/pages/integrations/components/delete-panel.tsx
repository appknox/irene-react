import { useMutation, useQueryClient } from '@tanstack/react-query';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsKey } from '@/features/rasp/queries/integrations';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { integrationName } from '../utils';
import { Question } from './question';
import { SidePanel } from './side-panel';

/** What the panel says: Splunk is disconnected, and anything else deleted. */
function questionOf(integration: ApiRaspIntegrationRow, isSplunk: boolean) {
  const name = integrationName(integration);

  return isSplunk
    ? {
        title: akMT('rasp.integrations.deleteQuestion.disconnectTitle'),
        text: akMT('rasp.integrations.deleteQuestion.disconnectText'),
        confirmText: akMT('rasp.integrations.deleteQuestion.disconnect'),
        cancelText: akMT('cancel'),
        done: akMT('rasp.integrations.done.disconnected'),
      }
    : {
        title: akMT('rasp.integrations.deleteQuestion.title', { name }),
        text: akMT('rasp.integrations.deleteQuestion.text'),
        confirmText:
          integration.kind === 'webhook'
            ? akMT('rasp.integrations.actions.delete')
            : akMT('rasp.integrations.actions.deleteOther'),
        cancelText: akMT('rasp.integrations.deleteQuestion.keep'),
        done: akMT('rasp.integrations.done.deleted', { name }),
      };
}

/** Props for `DeletePanel`. */
interface DeletePanelProps {
  isOpen: boolean;
  integration: ApiRaspIntegrationRow;
  isSplunk: boolean;
  onClose: () => void;
  onDeleted?: () => void;
}

/**
 * The panel that asks before an integration is deleted, or Splunk disconnected.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.integration - The integration.
 * @param props.isSplunk - Whether it is the connected Splunk, which is disconnected.
 * @param props.onClose - Called when it is closed.
 * @param props.onDeleted - Called once it is deleted.
 */
export function DeletePanel({
  isOpen,
  integration,
  isSplunk,
  onClose,
  onDeleted,
}: Readonly<DeletePanelProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const { title, text, confirmText, cancelText, done } = questionOf(integration, isSplunk);

  const remove = useMutation({
    mutationFn: () => RaspService.deleteIntegration(organizationId, integration.id),
    onSuccess: () => {
      akNotify.success(done);
      onClose();
      onDeleted?.();

      return queryClient.invalidateQueries({
        queryKey: [...raspIntegrationsKey(organizationId), 'list'],
      });
    },
  });

  const close = () => {
    remove.reset();
    onClose();
  };

  return (
    <SidePanel isOpen={isOpen} title={title} onClose={close}>
      <Question
        text={text}
        confirmText={confirmText}
        cancelText={cancelText}
        isWorking={remove.isPending}
        error={remove.isError ? raspRefusalText(remove.error) : undefined}
        onConfirm={() => remove.mutate()}
        onCancel={close}
      />
    </SidePanel>
  );
}
