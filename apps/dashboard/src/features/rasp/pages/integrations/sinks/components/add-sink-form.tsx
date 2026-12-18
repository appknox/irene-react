import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RASP_ADD_SINK_ID } from '@/features/rasp/pages/integrations/anchors';
import { raspIntegrationsKeys } from '@/features/rasp/queries/integrations';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/** The kinds of sink rasp-api accepts, in the order the form offers them. */
const SINK_KINDS = ['webhook', 'splunk', 'sentinel', 'slack'] as const;

/** The longest name, endpoint and secret rasp-api accepts. */
const MAX_NAME = 128;
const MAX_URL = 512;
const MAX_SECRET = 256;

/**
 * The form that adds a sink: its kind, name, endpoint and signing secret.
 *
 * The secret is written once and never read back. The endpoint is checked by
 * rasp-api against its egress rules, so a refusal names why it was refused.
 * On success the form clears and the sinks are read again.
 */
export function RaspAddSinkForm() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  const [kind, setKind] = useState<string>(SINK_KINDS[0]);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');

  const create = useMutation({
    mutationFn: () =>
      RaspService.createIntegration(organizationId, {
        kind,
        name: name.trim(),
        url: url.trim(),
        secret: secret || undefined,
      }),
    onSuccess: () => {
      setName('');
      setUrl('');
      setSecret('');
      void queryClient.invalidateQueries({ queryKey: raspIntegrationsKeys.sinks(organizationId) });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <RaspPanel
      title={akMT('rasp.integrations.add.title')}
      note={akMT('rasp.integrations.add.note')}
    >
      <form
        id={RASP_ADD_SINK_ID}
        onSubmit={submit}
        className="flex scroll-mt-4 flex-wrap items-end gap-4 px-4 py-3"
        data-test-rasp-add-sink-form
      >
        <div className="flex w-60 flex-col gap-1">
          <AkLabel id="rasp-sink-kind-label" size="small">
            {akMT('rasp.integrations.add.kind')}
          </AkLabel>

          <AkSelect value={kind} onValueChange={setKind}>
            <AkSelectTrigger aria-labelledby="rasp-sink-kind-label" className="h-9 w-full">
              <AkSelectValue />
            </AkSelectTrigger>

            <AkSelectContent position="popper">
              {SINK_KINDS.map((option) => (
                <AkSelectItem key={option} value={option}>
                  {akMT(`rasp.integrations.add.kinds.${option}`)}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>
        </div>

        <div className="flex w-40 flex-col gap-1">
          <AkLabel htmlFor="rasp-sink-name" size="small">
            {akMT('rasp.integrations.add.name')}
          </AkLabel>

          <AkInput
            id="rasp-sink-name"
            value={name}
            maxLength={MAX_NAME}
            placeholder={akMT('rasp.integrations.add.namePlaceholder')}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="flex w-80 flex-col gap-1">
          <AkLabel htmlFor="rasp-sink-url" size="small">
            {akMT('rasp.integrations.add.url')}
          </AkLabel>

          <AkInput
            id="rasp-sink-url"
            type="url"
            required
            value={url}
            maxLength={MAX_URL}
            placeholder={akMT('rasp.integrations.add.urlPlaceholder')}
            onChange={(event) => setUrl(event.target.value)}
          />
        </div>

        <div className="flex w-60 flex-col gap-1">
          <AkLabel htmlFor="rasp-sink-secret" size="small">
            {akMT('rasp.integrations.add.secret')}
          </AkLabel>

          <AkInput
            id="rasp-sink-secret"
            type="password"
            autoComplete="new-password"
            value={secret}
            maxLength={MAX_SECRET}
            placeholder={akMT('rasp.integrations.add.secretPlaceholder')}
            onChange={(event) => setSecret(event.target.value)}
          />
        </div>

        <AkButton type="submit" disabled={!url.trim()} loading={create.isPending}>
          {akMT('rasp.integrations.add.submit')}
        </AkButton>
      </form>

      <RaspPanelBody>
        {create.isError && (
          <AkAlert variant="error" data-test-rasp-add-sink-error>
            <AkAlertDescription>{raspRefusalText(create.error)}</AkAlertDescription>
          </AkAlert>
        )}

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.integrations.add.footnote')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
