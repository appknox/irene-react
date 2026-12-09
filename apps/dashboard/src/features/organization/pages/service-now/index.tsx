import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Fragment, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { IntegrationService, type ApiServiceNowTable } from '@irene/api/services/integration';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkFormProvider } from '@irene/ui/ak-form';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import serviceNowIcon from '@irene/ui/images/service-now.png';
import { akNotify } from '@irene/ui/notify';

import {
  integrationKeys,
  serviceNowColumnsOptions,
  serviceNowIntegrationOptions,
  serviceNowTablesOptions,
} from '@/queries/integration';

import { hostDrawsTheWait, useHoldScreenWhile } from '@/embed/screen-wait';
import { ORGANIZATION_SETTINGS_TABS } from '@/features/organization/layout/settings-tabs';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useOrganization } from '@/hooks/use-organization';

import {
  buildServiceNowSchema,
  type ServiceNowFormSchema,
} from '../integrations/schemas/integration-forms';

import {
  buildCustomFieldMapping,
  isCustomTable,
  isSafeKey,
  resolveTableName,
  SEARCH_DEBOUNCE_MS,
  toColumnChoices,
  type FieldMapping,
} from './mapping';

import { ServiceNowIntegrated } from './components/integrated';
import { ServiceNowStepOne } from './components/step-one';
import { ServiceNowStepTwo } from './components/step-two';

/*
  The table the first step is saved against.

  Saving the credentials sends a table too, because the server takes one on
  every write; the real choice is made in the second step and sent again with
  it, so the first is irene's own placeholder rather than anything the reader
  picked.
*/
const PLACEHOLDER_TABLE = String(ENUMS.SERVICE_NOW_TABLE_SELECTION.SN_VUL_APP_VULNERABLE_ITEM);

/** Nothing chosen yet, which is what the table select opens on. */
const NO_TABLE = '';

/**
 * The screen a ServiceNow instance is connected on.
 *
 * It is a page of its own rather than a drawer, as irene makes it: the mapping
 * a custom table needs is a table in itself, and would not sit in the strip a
 * drawer gives it.
 *
 * The connection is made in two steps. The first sends the instance, the
 * account and its password, which the server checks and keeps; the second
 * sends the table and, for a custom one, which column each Appknox field is
 * written into. A run abandoned between them leaves the credentials behind, so
 * the screen opens on the second step's form with them already filled in.
 */
export function OrganizationServiceNowPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { selected } = useOrganization();

  const [isStepTwo, setIsStepTwo] = useState(false);
  const [isConfirmingDisconnect, setIsConfirmingDisconnect] = useState(false);
  const [autoPush, setAutoPush] = useState(false);
  const [table, setTable] = useState(NO_TABLE);
  const [customQuery, setCustomQuery] = useState('');
  const [customTable, setCustomTable] = useState<ApiServiceNowTable | null>(null);
  const [mapping, setMapping] = useState<FieldMapping>({});

  const serviceNow = useQuery(serviceNowIntegrationOptions(selected?.id));

  const connection = serviceNow.data ?? null;

  const isConnected = Boolean(
    connection?.instance_url && connection?.username && connection?.is_complete
  );

  /* The host keeps its own placeholder up while the connection is read. */
  useHoldScreenWhile(serviceNow.isLoading);

  const form = useForm<ServiceNowFormSchema>({
    resolver: zodResolver(buildServiceNowSchema()),
    defaultValues: { instanceUrl: '', username: '', password: '' },
  });

  /*
    An unfinished run's credentials, put back into the form. The password is not
    among them — the server stores it and never returns it — so it is asked
    for again.
  */
  useEffect(() => {
    if (connection && !connection.is_complete && connection.instance_url) {
      form.reset({
        instanceUrl: connection.instance_url,
        username: connection.username,
        password: '',
      });
    }
  }, [connection, form]);

  const settledQuery = useDebouncedValue(customQuery, SEARCH_DEBOUNCE_MS);

  const tables = useQuery({
    ...serviceNowTablesOptions(selected?.id, settledQuery),
    enabled:
      selected?.id !== undefined &&
      settledQuery.trim().length > 0 &&
      isCustomTable(table) &&
      customTable === null,
  });

  /* Typing counts as searching, so the dropdown never speaks for text nobody searched. */
  const isSearching = customQuery.trim() !== settledQuery.trim() || tables.isFetching;

  const columns = useQuery(serviceNowColumnsOptions(selected?.id, customTable?.name));
  const columnChoices = toColumnChoices(columns.data ?? []);

  /** Drops the table, its columns and the mapping, which belong to the table that was chosen. */
  const forgetTableChoice = () => {
    setCustomQuery('');
    setCustomTable(null);
    setMapping({});
  };

  const showError = (error: unknown) =>
    akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain'));

  const saveCredentials = useMutation({
    mutationFn: (details: ServiceNowFormSchema) =>
      IntegrationService.setServiceNowIntegration(Number(selected?.id), {
        instance_url: details.instanceUrl.trim(),
        username: details.username.trim(),
        password: details.password,
        auto_push: autoPush,
        table_name: PLACEHOLDER_TABLE,
        is_complete: false,
      }),

    onSuccess: () => setIsStepTwo(true),
    onError: showError,
  });

  const complete = useMutation({
    mutationFn: () => {
      const details = form.getValues();

      return IntegrationService.setServiceNowIntegration(Number(selected?.id), {
        instance_url: details.instanceUrl.trim(),
        username: details.username.trim(),
        password: details.password,
        table_name: table,
        auto_push: autoPush,
        is_complete: true,
        custom_table_name: isCustomTable(table) ? (customTable?.name ?? '') : '',
        custom_field_mapping: buildCustomFieldMapping(mapping),
      });
    },

    onSuccess: async () => {
      akNotify.success(akMT('serviceNowIntegrated'));
      setIsStepTwo(false);

      await queryClient.invalidateQueries({ queryKey: integrationKeys.serviceNow(selected?.id) });
    },

    onError: showError,
  });

  const revoke = useMutation({
    mutationFn: () => IntegrationService.revokeServiceNowIntegration(Number(selected?.id)),

    onSuccess: async () => {
      akNotify.success(akMT('serviceNow.willBeRevoked'));
      setIsConfirmingDisconnect(false);
      setIsStepTwo(false);
      setTable(NO_TABLE);
      forgetTableChoice();
      form.reset({ instanceUrl: '', username: '', password: '' });

      await queryClient.invalidateQueries({ queryKey: integrationKeys.serviceNow(selected?.id) });
    },

    onError: () => akNotify.error(akMT('pleaseTryAgain')),
  });

  /* A standard table needs nothing further; a custom one needs naming and at least one mapping. */
  const isTableChosen = table !== NO_TABLE && (!isCustomTable(table) || customTable !== null);

  const canIntegrate =
    isTableChosen &&
    !columns.isFetching &&
    !complete.isPending &&
    (!isCustomTable(table) || Object.values(mapping).some(Boolean));

  /* Back out of the second step before leaving the screen, as irene steps back. */
  const goBack = () => {
    if (isStepTwo) {
      setIsStepTwo(false);
      setTable(NO_TABLE);
      forgetTableChoice();

      return;
    }

    void navigate({ to: ORGANIZATION_SETTINGS_TABS.integrations });
  };

  const chooseTable = (choice: string) => {
    setTable(choice);
    forgetTableChoice();
  };

  const changeMapping = (sourceKey: string, column: string | undefined) => {
    if (!isSafeKey(sourceKey)) {
      return;
    }

    setMapping((current) => ({ ...current, [sourceKey]: column }));
  };

  return (
    <div className="flex h-[calc(100vh-280px)] flex-col bg-background" data-test-service-now>
      <div className="flex shrink-0 items-center justify-between border-border border-b px-5.25 py-3.5">
        <div className="flex items-center gap-2">
          {!isConfirmingDisconnect && (
            <AkIconButton
              type="button"
              onClick={goBack}
              aria-label={akMT('back')}
              data-test-service-now-back
            >
              <AkIcon name="material-symbols:arrow-back" />
            </AkIconButton>
          )}

          <img src={serviceNowIcon} alt="ServiceNow" className="size-8 object-contain" />

          <AkTypography tag="h1" variant="subtitle1">
            {akMT('serviceNow.newTitle')}
          </AkTypography>
        </div>

        {!isConnected && !isConfirmingDisconnect && (
          <div
            className="rounded-full border border-border bg-background-subtle px-3.5 py-1.25"
            data-test-service-now-step
          >
            <AkTypography variant="subtitle1" className="font-bold">
              {isStepTwo ? akMT('serviceNow.configureStep2') : akMT('serviceNow.configureStep1')}
            </AkTypography>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {serviceNow.isLoading && !hostDrawsTheWait() && (
          <div className="flex justify-center p-8.75">
            <AkSpinner className="size-8" />
          </div>
        )}

        {!serviceNow.isLoading && isConfirmingDisconnect && (
          <div className="px-7 py-5.25">
            <AkTypography data-test-service-now-revoke-question>
              {akMT('confirmBox.revokeServiceNow')}
            </AkTypography>
          </div>
        )}

        {!serviceNow.isLoading && !isConfirmingDisconnect && isConnected && (
          <ServiceNowIntegrated
            instanceUrl={connection?.instance_url ?? ''}
            username={connection?.username ?? ''}
            tableName={resolveTableName(
              connection?.table_name ?? '',
              connection?.custom_table_name ?? ''
            )}
            autoPush={connection?.auto_push ?? false}
          />
        )}

        {!serviceNow.isLoading && !isConfirmingDisconnect && !isConnected && isStepTwo && (
          <ServiceNowStepTwo
            table={table}
            onTableChange={chooseTable}
            customTable={{
              query: customQuery,
              suggestions: tables.data ?? [],
              isSearching,
              error: tables.isError
                ? (getApiErrorMessage(tables.error) ?? akMT('pleaseTryAgain'))
                : null,
              selected: customTable,
              onQueryChange: setCustomQuery,
              onSelect: setCustomTable,
              onClear: forgetTableChoice,
            }}
            columns={{ items: columnChoices, isLoading: columns.isFetching }}
            mapping={{ value: mapping, onChange: changeMapping }}
          />
        )}

        {!serviceNow.isLoading && !isConfirmingDisconnect && !isConnected && !isStepTwo && (
          <AkFormProvider {...form}>
            <form noValidate>
              <ServiceNowStepOne autoPush={autoPush} onAutoPushChange={setAutoPush} />
            </form>
          </AkFormProvider>
        )}
      </div>

      {!serviceNow.isLoading && (
        <div className="flex shrink-0 items-center gap-2.75 bg-background px-5.25 py-3.5 shadow-4">
          {isConfirmingDisconnect && (
            <Fragment>
              <AkButton
                loading={revoke.isPending}
                onClick={() => revoke.mutate()}
                data-test-service-now-revoke-confirm
              >
                {akMT('yesDisconnect')}
              </AkButton>

              <AkButton
                variant="outlined"
                color="neutral"
                disabled={revoke.isPending}
                onClick={() => setIsConfirmingDisconnect(false)}
                data-test-service-now-revoke-cancel
              >
                {akMT('cancel')}
              </AkButton>
            </Fragment>
          )}

          {!isConfirmingDisconnect && isConnected && (
            <AkButton
              variant="outlined"
              color="neutral"
              onClick={() => setIsConfirmingDisconnect(true)}
              data-test-service-now-disconnect
            >
              {akMT('disconnect')}
            </AkButton>
          )}

          {!isConfirmingDisconnect && !isConnected && isStepTwo && (
            <AkButton
              loading={complete.isPending}
              disabled={!canIntegrate}
              onClick={() => complete.mutate()}
              data-test-service-now-integrate
            >
              {akMT('integrate')}
            </AkButton>
          )}

          {!isConfirmingDisconnect && !isConnected && !isStepTwo && (
            <AkButton
              loading={saveCredentials.isPending}
              onClick={() => void form.handleSubmit((details) => saveCredentials.mutate(details))()}
              data-test-service-now-proceed
            >
              {akMT('saveAndProceed')}
            </AkButton>
          )}
        </div>
      )}
    </div>
  );
}
