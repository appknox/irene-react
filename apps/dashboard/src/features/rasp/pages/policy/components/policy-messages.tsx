import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { RaspService, type ApiRaspMessageEntryRequest } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription, AkAlertTitle } from '@irene/ui/ak-alert';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import {
  raspCurrentPolicyOptions,
  raspLocaleTableOptions,
  raspMessagesOptions,
  raspPolicyKeys,
} from '@/features/rasp/queries/policy';

import { RaspPanel } from '@/features/rasp/components/rasp-panel';
import { RaspStatTile, RaspStatTiles } from '@/features/rasp/components/rasp-stat-tile';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { formatRaspCount } from '@/features/rasp/utils/format';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import {
  RASP_MESSAGE_LANGUAGES,
  raspMessageKeyRows,
  raspMissingCells,
  raspReferencedMessageKeys,
} from '../utils';

import { useRaspPolicyApp } from '../use-policy-app';
import { RaspMessageForm } from './message-form';
import { RaspMessagesTable } from './messages-table';
import { RaspPolicyAppSelect } from './policy-app-select';

/** Props for `RaspPolicyMessages`. */
interface RaspPolicyMessagesProps {
  app?: string;
  onAppChange: (appId: string) => void;
}

/**
 * The texts the policy shows on the device, per key and language. The policy
 * carries a key, never a text; the table travels with the wrap, and a key with
 * no text falls back to the safe message, which the device counts.
 *
 * The fallback preview names, per locale, how many of the keys the live policy
 * references the table cannot fill. Adding and deleting texts needs
 * `policy:write`.
 *
 * @param props.app - The app in the address, if any.
 * @param props.onAppChange - Puts another app in the address.
 */
export function RaspPolicyMessages({ app, onAppChange }: Readonly<RaspPolicyMessagesProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const canWrite = useRaspCan('policy:write');
  const { apps, appId } = useRaspPolicyApp(app);

  const messages = useQuery(raspMessagesOptions(organizationId, appId));
  const table = useQuery(raspLocaleTableOptions(organizationId, appId));
  const policy = useQuery(raspCurrentPolicyOptions(organizationId, appId));

  const [search, setSearch] = useState('');
  const [onlyMissing, setOnlyMissing] = useState(false);

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: raspPolicyKeys.messages(organizationId, appId) });

  const save = useMutation({
    mutationFn: (entry: ApiRaspMessageEntryRequest) =>
      RaspService.putMessage(organizationId, appId, entry),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: ({ language, key }: { language: string; key: string }) =>
      RaspService.deleteMessage(organizationId, appId, language, key),
    onSuccess: refresh,
  });

  const entries = useMemo(() => messages.data ?? [], [messages.data]);
  const keyRows = useMemo(() => raspMessageKeyRows(entries), [entries]);
  const referenced = raspReferencedMessageKeys(policy.data?.document);
  const missing = table.data ? raspMissingCells(table.data, referenced) : {};
  const missingTotal = Object.values(missing).reduce((sum, count) => sum + count, 0);
  const locales = Object.keys(table.data?.locales ?? {});
  const needle = search.trim().toLowerCase();

  const shownRows = keyRows
    .filter((row) => row.key.includes(needle))
    .filter((row) => !onlyMissing || row.texts.length < RASP_MESSAGE_LANGUAGES.length);

  return (
    <>
      <RaspStatTiles>
        <RaspStatTile
          label={akMT('rasp.policy.messages.tiles.keys')}
          isLoading={messages.isPending}
          value={formatRaspCount(keyRows.length)}
          footnote={akMT('rasp.policy.messages.tiles.referenced', { count: referenced.length })}
        />

        <RaspStatTile
          label={akMT('rasp.policy.messages.tiles.missing')}
          isLoading={table.isPending}
          value={table.isError ? akMT('rasp.common.unknown') : formatRaspCount(missingTotal)}
          footnote={akMT('rasp.policy.messages.tiles.missingHint')}
        />

        <RaspStatTile
          label={akMT('rasp.policy.messages.tiles.languages')}
          isLoading={table.isPending}
          value={table.isError ? akMT('rasp.common.unknown') : formatRaspCount(locales.length)}
          footnote={
            table.data &&
            akMT('rasp.policy.messages.tiles.languagesHint', {
              locales: locales.join(', ') || akMT('rasp.common.none'),
              fallback: table.data.defaultLocale,
            })
          }
        />
      </RaspStatTiles>

      {table.isError && <RaspErrorState error={table.error} onRetry={() => void table.refetch()} />}

      {referenced.length > 0 && locales.length > 0 && (
        <AkAlert variant="warning" role="status" data-test-rasp-messages-fallback-preview>
          <AkAlertTitle>{akMT('rasp.policy.messages.preview.title')}</AkAlertTitle>

          <AkAlertDescription>
            <span>{akMT('rasp.policy.messages.preview.body', { count: referenced.length })}</span>

            <span className="flex flex-wrap gap-2">
              {Object.entries(missing).map(([locale, count]) => (
                <RaspStatusChip
                  key={locale}
                  status={count ? 'warned' : 'ok'}
                  label={akMT('rasp.policy.messages.preview.locale', { locale, count })}
                />
              ))}
            </span>
          </AkAlertDescription>
        </AkAlert>
      )}

      <AkAlert variant="info" role="status">
        <AkAlertTitle>{akMT('rasp.policy.messages.fallback.title')}</AkAlertTitle>

        <AkAlertDescription>{akMT('rasp.policy.messages.fallback.body')}</AkAlertDescription>
      </AkAlert>

      <RaspPanel
        title={akMT('rasp.policy.messages.title')}
        note={akMT('rasp.policy.messages.note')}
      >
        <div className="flex flex-wrap items-end gap-4 px-4 py-3">
          <RaspPolicyAppSelect
            id="rasp-messages-app"
            apps={apps.data ?? []}
            appId={appId}
            onChange={onAppChange}
          />

          <div className="flex w-60 flex-col gap-1">
            <AkLabel htmlFor="rasp-messages-filter" size="small">
              {akMT('rasp.policy.messages.filterLabel')}
            </AkLabel>

            <AkInput
              id="rasp-messages-filter"
              value={search}
              maxLength={128}
              placeholder={akMT('rasp.policy.messages.filterPlaceholder')}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <label className="flex h-9 items-center gap-1">
            <AkCheckbox
              checked={onlyMissing}
              onCheckedChange={(checked) => setOnlyMissing(checked === true)}
            />

            <AkTypography tag="span" variant="body2">
              {akMT('rasp.policy.messages.onlyMissing')}
            </AkTypography>
          </label>

          <AkTypography variant="body2" color="textSecondary" className="ml-auto">
            {akMT('rasp.policy.messages.counts', {
              keys: keyRows.length,
              texts: entries.length,
            })}
          </AkTypography>
        </div>

        {remove.isError && (
          <div className="px-4 pb-3">
            <AkAlert variant="error" data-test-rasp-message-delete-refused>
              <AkAlertDescription>{raspRefusalText(remove.error)}</AkAlertDescription>
            </AkAlert>
          </div>
        )}

        {messages.isPending && <RaspLoadingState />}

        {messages.isError && (
          <RaspErrorState error={messages.error} onRetry={() => void messages.refetch()} />
        )}

        {messages.isSuccess && keyRows.length === 0 && (
          <RaspEmptyState
            title={akMT('rasp.policy.messages.emptyTitle')}
            hint={akMT('rasp.policy.messages.emptyHint')}
          />
        )}

        {keyRows.length > 0 && (
          <RaspMessagesTable
            rows={shownRows}
            canDelete={canWrite}
            isDeleting={remove.isPending}
            onDelete={(language, key) => remove.mutate({ language, key })}
          />
        )}
      </RaspPanel>

      {canWrite && (
        <RaspMessageForm
          isSaving={save.isPending}
          refusal={
            save.isError
              ? akMT('rasp.policy.messages.add.refused', { refusal: raspRefusalText(save.error) })
              : ''
          }
          onSave={(entry, onSaved) => save.mutate(entry, { onSuccess: onSaved })}
        />
      )}
    </>
  );
}
