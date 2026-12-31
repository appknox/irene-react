import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { RaspService, type ApiRaspIntegrationRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsKey } from '@/features/rasp/queries/integrations';

import { checkSplunk } from '../check-splunk';
import { EVERYTHING, isHttpsAddress, LONGEST, saveRefusalText } from '../utils';
import { FilterFields } from './filter-fields';
import { FormError } from './form-error';
import { TextField } from './text-field';

/** What is wrong with a field, undefined when nothing is. */
interface FormErrors {
  name?: string;
  url?: string;
  token?: string;
}

/** What the form starts with: the settings being edited, or a new webhook. */
const startOf = (integration?: ApiRaspIntegrationRow) => ({
  name: integration?.name ?? '',
  url: integration?.url ?? '',
  token: '',
  index: integration?.index ?? '',
  appIds: integration?.appIds ?? EVERYTHING.appIds,
  minSeverity: integration?.minSeverity ?? EVERYTHING.minSeverity,
  includeIds: integration?.includeIds ?? EVERYTHING.includeIds,
});

/** Props for `IntegrationForm`. */
interface IntegrationFormProps {
  integration?: ApiRaspIntegrationRow;
  onClose: () => void;
  onSaved: (integration: ApiRaspIntegrationRow, secret?: string) => void;
}

/**
 * The fields that add a webhook, or edit a webhook or Splunk. Splunk's token
 * is never read back: its field starts empty, and stays the token when left so.
 *
 * @param props.integration - What is edited; a new webhook without it.
 * @param props.onClose - Called by Cancel.
 * @param props.onSaved - Called with what was saved, and a new webhook's signing secret.
 */
export function IntegrationForm({ integration, onClose, onSaved }: Readonly<IntegrationFormProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const isSplunk = integration?.kind === 'splunk';
  const [fields, setFields] = useState(() => startOf(integration));
  const [errors, setErrors] = useState<FormErrors>({});

  const { appIds, minSeverity, includeIds } = fields;
  const name = fields.name.trim();
  const url = fields.url.trim();
  const token = fields.token.trim();

  const save = useMutation({
    mutationFn: async (): Promise<{ integration: ApiRaspIntegrationRow; secret?: string }> => {
      const filters = { appIds, minSeverity, includeIds };

      if (!integration) {
        return RaspService.createIntegration(organizationId, {
          ...filters,
          kind: 'webhook',
          name,
          url,
          generateSecret: true,
        });
      }

      if (token) {
        await checkSplunk(organizationId, { url, token });
      }

      const own = isSplunk ? { index: fields.index.trim(), token: token || undefined } : { name };

      return RaspService.updateIntegration(organizationId, integration.id, {
        ...filters,
        ...own,
        url,
        settingsRevision: integration.settingsRevision,
      });
    },
    onSuccess: (answer) => {
      void queryClient.invalidateQueries({ queryKey: raspIntegrationsKey(organizationId) });
      onSaved(answer.integration, answer.secret);
    },
    gcTime: 0,
  });

  const change = (next: Partial<typeof fields>) => {
    setFields((current) => ({ ...current, ...next }));

    /* Whether the token is needed depends on the address too. */
    setErrors((current) => ({
      name: 'name' in next ? undefined : current.name,
      url: 'url' in next ? undefined : current.url,
      token: 'token' in next || 'url' in next ? undefined : current.token,
    }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const found: FormErrors = {
      name: isSplunk || name ? undefined : akMT('rasp.integrations.form.errors.name'),
      url: isHttpsAddress(url) ? undefined : akMT('rasp.integrations.form.errors.address'),
      token:
        isSplunk && !token && url !== integration.url
          ? akMT('rasp.integrations.form.errors.tokenAgain')
          : undefined,
    };

    setErrors(found);

    if (!found.name && !found.url && !found.token) {
      save.mutate();
    }
  };

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate autoComplete="off" onSubmit={submit}>
      <AkDrawerBody className="flex flex-col gap-5">
        {!isSplunk && (
          <TextField
            label={akMT('rasp.integrations.form.name')}
            placeholder={akMT('rasp.integrations.form.namePlaceholder')}
            value={fields.name}
            maxLength={LONGEST.name}
            error={errors.name}
            onChange={(next) => change({ name: next })}
          />
        )}

        <TextField
          label={
            isSplunk ? akMT('rasp.integrations.form.splunkUrl') : akMT('rasp.integrations.form.url')
          }
          placeholder={akMT('rasp.integrations.form.urlPlaceholder')}
          value={fields.url}
          maxLength={LONGEST.address}
          error={errors.url}
          onChange={(next) => change({ url: next })}
        />

        {isSplunk && (
          <>
            <TextField
              label={akMT('rasp.integrations.form.token')}
              type="password"
              hint={akMT('rasp.integrations.form.tokenKept')}
              value={fields.token}
              maxLength={LONGEST.token}
              error={errors.token}
              onChange={(next) => change({ token: next })}
            />

            <TextField
              label={akMT('rasp.integrations.form.index')}
              hint={akMT('rasp.integrations.form.indexHint')}
              value={fields.index}
              maxLength={LONGEST.index}
              onChange={(index) => change({ index })}
            />
          </>
        )}

        <FilterFields
          filters={fields}
          initialApps={integration?.appIds ?? EVERYTHING.appIds}
          onChange={change}
        />

        {save.isError && <FormError text={saveRefusalText(save.error)} />}
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton type="submit" loading={save.isPending}>
          {integration
            ? akMT('rasp.integrations.form.save')
            : akMT('rasp.integrations.webhooks.add')}
        </AkButton>

        <AkButton type="button" variant="outlined" color="neutral" onClick={onClose}>
          {akMT('cancel')}
        </AkButton>
      </AkDrawerFooter>
    </form>
  );
}
