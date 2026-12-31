import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  RaspService,
  type ApiRaspDeliveryRow,
  type ApiRaspIntegrationRow,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkCodeBlock } from '@irene/ui/ak-code-block';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { akNotify } from '@irene/ui/notify';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { DetailsSection } from '@/features/rasp/pages/threats/components/details-parts';
import { raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspDeliveryOptions, raspIntegrationsKey } from '@/features/rasp/queries/integrations';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';

import { answerText, DELIVERY_CHIP, deliveryStatus } from '../utils';
import { SidePanel } from './side-panel';

/** The facts of a delivery. */
function factsOf(delivery: ApiRaspDeliveryRow) {
  const status = deliveryStatus(delivery.state);

  const answer =
    status === 'delivered'
      ? akMT('rasp.integrations.answer.accepted')
      : answerText({ statusCode: delivery.lastStatusCode, errorClass: delivery.lastErrorClass });

  return [
    {
      id: 'status',
      label: akMT('rasp.integrations.delivery.status'),
      value: (
        <RaspStatusChip
          status={DELIVERY_CHIP[status]}
          label={akMT(`rasp.integrations.deliveries.statuses.${status}`)}
        />
      ),
    },
    {
      id: 'event',
      label: akMT('rasp.integrations.delivery.event'),
      value: raspDetectionName(delivery.detection),
    },
    { id: 'app', label: akMT('rasp.integrations.delivery.app'), value: delivery.appId },
    {
      id: 'found',
      label: akMT('rasp.integrations.delivery.found'),
      value: <RaspTimestamp iso={delivery.createdAt} withRelative={false} />,
    },
    ...(status === 'delivered'
      ? [
          {
            id: 'deliveredAt',
            label: akMT('rasp.integrations.delivery.deliveredAt'),
            value: <RaspTimestamp iso={delivery.deliveredAt} withRelative={false} />,
          },
        ]
      : []),
    ...(status === 'waiting'
      ? [
          {
            id: 'nextAttempt',
            label: akMT('rasp.integrations.delivery.nextAttempt'),
            value: <RaspTimestamp iso={delivery.nextAttemptAt} withRelative={false} />,
          },
        ]
      : []),
    {
      id: 'attempts',
      label: akMT('rasp.integrations.delivery.attempts'),
      value: formatRaspCount(delivery.attempts),
    },
    {
      id: 'answer',
      label: akMT('rasp.integrations.delivery.answer'),
      value: answer || akMT('rasp.common.none'),
    },
    {
      id: 'eventId',
      label: akMT('rasp.integrations.delivery.eventId'),
      value: <span className="font-mono break-all">{delivery.deviceEventId}</span>,
    },
  ];
}

/** Props for `DeliveryDetails`. */
interface DeliveryDetailsProps {
  integrationId: string;
  deliveryId: string;
  canResend: boolean;
  onClose: () => void;
}

/** The facts and the event, and for a failed one the button that sends it again. */
function DeliveryDetails({
  integrationId,
  deliveryId,
  canResend,
  onClose,
}: Readonly<DeliveryDetailsProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const details = useQuery(raspDeliveryOptions(organizationId, integrationId, deliveryId));

  const { copy } = useCopyToClipboard({
    successMessage: akMT('rasp.integrations.done.eventCopied'),
  });

  const resend = useMutation({
    mutationFn: () => RaspService.resendDelivery(organizationId, integrationId, deliveryId),
    onSuccess: () => {
      akNotify.success(akMT('rasp.integrations.done.resent'));
      onClose();

      return queryClient.invalidateQueries({ queryKey: raspIntegrationsKey(organizationId) });
    },
    onError: (error) => akNotify.error(raspRefusalText(error)),
  });

  if (details.isPending) {
    return <RaspLoadingState label={akMT('rasp.integrations.delivery.loading')} rows={8} />;
  }

  if (!details.data) {
    return <RaspErrorState error={details.error} onRetry={() => void details.refetch()} />;
  }

  const { delivery, body } = details.data;

  return (
    <>
      <AkDrawerBody className="flex flex-col gap-4">
        <RaspKeyValues rows={factsOf(delivery)} />

        <DetailsSection title={akMT('rasp.integrations.delivery.body')}>
          <AkCodeBlock
            code={JSON.stringify(body, null, 2)}
            copyLabel={akMT('rasp.integrations.delivery.copy')}
            onCopy={(text) => void copy(text)}
          />
        </DetailsSection>
      </AkDrawerBody>

      <AkDrawerFooter>
        {canResend && deliveryStatus(delivery.state) === 'failed' && (
          <AkButton loading={resend.isPending} onClick={() => resend.mutate()}>
            {akMT('rasp.integrations.delivery.again')}
          </AkButton>
        )}

        <AkButton variant="outlined" color="neutral" onClick={onClose}>
          {akMT('close')}
        </AkButton>
      </AkDrawerFooter>
    </>
  );
}

/** Props for `DeliveryPanel`. */
interface DeliveryPanelProps {
  integration: ApiRaspIntegrationRow;
  deliveryId: string | undefined;
  canWrite: boolean;
  onClose: () => void;
}

/**
 * The panel with one delivery: what became of it, and the event as it is sent.
 *
 * @param props.integration - The integration it belongs to.
 * @param props.deliveryId - The delivery; closed without one.
 * @param props.canWrite - Whether the member may send a failed one again.
 * @param props.onClose - Called when it is closed.
 */
export const DeliveryPanel = ({
  integration,
  deliveryId,
  canWrite,
  onClose,
}: Readonly<DeliveryPanelProps>) => (
  <SidePanel
    isOpen={Boolean(deliveryId)}
    title={akMT('rasp.integrations.delivery.title')}
    onClose={onClose}
  >
    {deliveryId && (
      <DeliveryDetails
        integrationId={integration.id}
        deliveryId={deliveryId}
        canResend={canWrite && integration.status !== 'paused'}
        onClose={onClose}
      />
    )}
  </SidePanel>
);
