import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsKey } from '@/features/rasp/queries/integrations';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { integrationName } from '../utils';
import { DeletePanel } from './delete-panel';
import { RotatePanel } from './rotate-panel';

/** How long a pause offers to be undone, in milliseconds. */
const UNDO_MS = 6000;

/** What the last item reads. */
function deleteText(kind: string, isSplunk: boolean) {
  if (isSplunk) {
    return akMT('rasp.integrations.actions.disconnect');
  }

  return kind === 'webhook'
    ? akMT('rasp.integrations.actions.delete')
    : akMT('rasp.integrations.actions.deleteOther');
}

/** Props for `IntegrationMenu`. */
interface IntegrationMenuProps {
  integration: ApiRaspIntegrationRow;
  isSplunk?: boolean;
  onEdit?: () => void;
  onTest?: () => void;
  onDeleted?: () => void;
}

/**
 * What a member who may write does to an integration: pause or resume it,
 * rotate a webhook's secret, and delete it. In a table it offers Edit and a
 * test event too, which an integration's own page has beside it.
 *
 * @param props.integration - The integration.
 * @param props.isSplunk - Whether it is the connected Splunk, which is disconnected.
 * @param props.onEdit - Opens it for editing; not offered without it.
 * @param props.onTest - Sends a test event; not offered without it.
 * @param props.onDeleted - Called once it is deleted.
 */
export function IntegrationMenu({
  integration,
  isSplunk = false,
  onEdit,
  onTest,
  onDeleted,
}: Readonly<IntegrationMenuProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<'rotate' | 'delete'>();
  const name = integrationName(integration);
  const isPaused = integration.status === 'paused';
  const pausedNotice = `rasp-paused-${integration.id}`;

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: raspIntegrationsKey(organizationId) });

  /* Pressed in a notification, when this menu may be gone with its page. */
  const undoPause = async () => {
    try {
      await RaspService.actOnIntegration(organizationId, integration.id, 'resume');
      akNotify.success(akMT('rasp.integrations.done.pauseUndone'));
      await refresh();
    } catch (error) {
      akNotify.error(raspRefusalText(error));
    }
  };

  const onError = (error: Error) => akNotify.error(raspRefusalText(error));

  const resume = useMutation({
    mutationFn: () => RaspService.actOnIntegration(organizationId, integration.id, 'resume'),
    onSuccess: () => {
      akNotify.success(akMT('rasp.integrations.done.resumed', { name }));

      return refresh();
    },
    onError,
  });

  const pause = useMutation({
    mutationFn: () => RaspService.actOnIntegration(organizationId, integration.id, 'pause'),
    onSuccess: () => {
      akNotify.success(akMT('rasp.integrations.done.paused', { name }), {
        id: pausedNotice,
        duration: UNDO_MS,
        description: (
          <AkButton
            variant="text"
            size="sm"
            onClick={() => {
              akNotify.dismiss(pausedNotice);
              void undoPause();
            }}
          >
            {akMT('rasp.integrations.actions.undo')}
          </AkButton>
        ),
      });

      return refresh();
    },
    onError,
  });

  return (
    <>
      <AkMenu>
        <AkMenuTrigger asChild>
          <AkIconButton
            aria-label={akMT('rasp.integrations.actions.menu', { name })}
            data-test-rasp-integration-menu
          >
            <AkIcon name="material-symbols:more-vert" />
          </AkIconButton>
        </AkMenuTrigger>

        <AkMenuContent>
          {onEdit && (
            <AkMenuItem onSelect={onEdit}>{akMT('rasp.integrations.actions.edit')}</AkMenuItem>
          )}

          {onTest && !isPaused && (
            <AkMenuItem onSelect={onTest}>{akMT('rasp.integrations.actions.test')}</AkMenuItem>
          )}

          <AkMenuItem
            disabled={pause.isPending || resume.isPending}
            onSelect={() => (isPaused ? resume : pause).mutate()}
          >
            {isPaused
              ? akMT('rasp.integrations.actions.resume')
              : akMT('rasp.integrations.actions.pause')}
          </AkMenuItem>

          {integration.kind === 'webhook' && (
            <AkMenuItem onSelect={() => setAsking('rotate')}>
              {akMT('rasp.integrations.actions.rotate')}
            </AkMenuItem>
          )}

          <AkMenuItem color="primary" onSelect={() => setAsking('delete')}>
            {deleteText(integration.kind, isSplunk)}
          </AkMenuItem>
        </AkMenuContent>
      </AkMenu>

      <RotatePanel
        isOpen={asking === 'rotate'}
        webhook={integration}
        onClose={() => setAsking(undefined)}
      />

      <DeletePanel
        isOpen={asking === 'delete'}
        integration={integration}
        isSplunk={isSplunk}
        onClose={() => setAsking(undefined)}
        onDeleted={onDeleted}
      />
    </>
  );
}
