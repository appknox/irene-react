import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSinksOptions } from '@/features/rasp/queries/integrations';

import { RaspAddSinkForm } from './components/add-sink-form';
import { RaspDeliveryLog } from './components/delivery-log';
import { RaspSinksTable } from './components/sinks-table';
import { RaspSinksTiles } from './components/sinks-tiles';

/**
 * The sinks events go to besides the console: how many are connected and what
 * they delivered, every sink with its state and last error, the delivery log of
 * the one opened, and the form that adds one.
 *
 * The sinks are read again every 10 seconds. Adding, resuming and deleting a
 * sink are offered to a member who may write integrations.
 */
export function RaspSinksPage() {
  const organizationId = useRaspOrganizationId();
  const sinks = useQuery(raspSinksOptions(organizationId));
  const canWrite = useRaspCan('integration:write');
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = sinks.data ?? [];
  const openSink = rows.find((sink) => sink.id === openId);

  return (
    <>
      <AkAlert variant="info" data-test-rasp-sinks-signing-note>
        <AkAlertDescription>{akMT('rasp.integrations.sinks.signingNote')}</AkAlertDescription>
      </AkAlert>

      <RaspSinksTiles sinks={rows} isLoading={sinks.isPending} />

      <RaspPanel
        title={akMT('rasp.integrations.sinks.panelTitle')}
        note={akMT('rasp.integrations.sinks.panelNote')}
      >
        {sinks.isPending && <RaspLoadingState />}

        {sinks.isError && (
          <RaspErrorState error={sinks.error} onRetry={() => void sinks.refetch()} />
        )}

        {sinks.isSuccess && rows.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.integrations.sinks.emptyTitle')}
            hint={canWrite ? akMT('rasp.integrations.sinks.emptyHint') : undefined}
          />
        )}

        {rows.length > 0 && (
          <RaspSinksTable
            sinks={rows}
            openId={openSink?.id ?? null}
            canWrite={canWrite}
            onToggleLog={(id) => setOpenId((current) => (current === id ? null : id))}
          />
        )}
      </RaspPanel>

      {openSink && <RaspDeliveryLog sink={openSink} onClose={() => setOpenId(null)} />}

      {canWrite && <RaspAddSinkForm />}
    </>
  );
}
