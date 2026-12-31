import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { RaspService, type ApiRaspAppKeyRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkTable } from '@irene/ui/ak-table';
import { akNotify } from '@irene/ui/notify';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspEmptyState, RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppKeysOptions, raspAppsKeys } from '@/features/rasp/queries/apps';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { keyColumns } from './key-columns';
import { NewKey } from './new-key';

/** Props for `AppKeys`. */
interface AppKeysProps {
  appId: string;
  canChange: boolean;
}

/**
 * The keys an app's pipeline builds with: which there are, a field that makes
 * one, and a question before one is revoked.
 *
 * @param props.appId - The app.
 * @param props.canChange - Whether the member may make and revoke them.
 */
export function AppKeys({ appId, canChange }: Readonly<AppKeysProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const keys = useQuery(raspAppKeysOptions(organizationId, appId));
  const [asked, setAsked] = useState<ApiRaspAppKeyRow>();
  const columns = useMemo(() => keyColumns(canChange ? setAsked : undefined), [canChange]);
  const caption = akMT('rasp.apps.settings.keys.caption');

  const revoke = useMutation({
    mutationFn: (key: ApiRaspAppKeyRow) => RaspService.revokeAppKey(organizationId, appId, key.id),
    onSuccess: (_, { name }) => akNotify.success(akMT('rasp.apps.settings.keys.revoked', { name })),
    onError: (error) => akNotify.error(raspRefusalText(error)),
    onSettled: () => {
      setAsked(undefined);

      return queryClient.invalidateQueries({
        queryKey: raspAppsKeys.appKeys(organizationId, appId),
      });
    },
  });

  return (
    <RaspPanel
      title={akMT('rasp.apps.settings.keys.title')}
      note={akMT('rasp.apps.settings.keys.note')}
    >
      {keys.isPending && (
        <div role="status">
          <span className="sr-only">{akMT('rasp.apps.settings.keys.loading')}</span>

          <TableSkeleton columns={columns} caption={caption} className="min-w-160" rows={2} />
        </div>
      )}

      {keys.isError && !keys.data && (
        <RaspErrorState error={keys.error} onRetry={() => void keys.refetch()} />
      )}

      {keys.data?.length === 0 && <RaspEmptyState title={akMT('rasp.apps.settings.keys.empty')} />}

      {keys.data && keys.data.length > 0 && (
        <AkTable
          columns={columns}
          data={keys.data}
          caption={caption}
          getRowId={(row) => row.id}
          className="min-w-160"
        />
      )}

      {canChange && <NewKey appId={appId} />}

      <AkConfirmBox
        isOpen={asked !== undefined}
        title={akMT('rasp.apps.settings.keys.revokeTitle')}
        description={akMT('rasp.apps.settings.keys.revokeQuestion', { name: asked?.name ?? '' })}
        confirmText={akMT('rasp.apps.settings.keys.revoke')}
        isWorking={revoke.isPending}
        onConfirm={() => asked && revoke.mutate(asked)}
        onCancel={() => setAsked(undefined)}
      />
    </RaspPanel>
  );
}
