import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { RaspService, type ApiRaspLicenceGrantRequest } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSettingsKeys } from '@/features/rasp/queries/settings';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

import { buildLicenceGrant, LICENCE_PLATFORMS, type LicenceGrantForm } from '../utils';

const EMPTY_FORM: LicenceGrantForm = {
  account: '',
  appId: '',
  platform: '*',
  bundle: '',
  endsOn: '',
};

/** The text fields of the grant, each with its label, placeholder and width. */
const TEXT_FIELDS: {
  field: 'account' | 'appId' | 'bundle';
  label: () => string;
  placeholder: () => string;
}[] = [
  {
    field: 'account',
    label: () => akMT('rasp.settings.licensing.grant.account'),
    placeholder: () => akMT('rasp.settings.licensing.grant.accountPlaceholder'),
  },
  {
    field: 'appId',
    label: () => akMT('rasp.settings.licensing.grant.appId'),
    placeholder: () => akMT('rasp.settings.licensing.grant.appIdPlaceholder'),
  },
  {
    field: 'bundle',
    label: () => akMT('rasp.settings.licensing.grant.bundle'),
    placeholder: () => akMT('rasp.settings.licensing.grant.bundlePlaceholder'),
  },
];

/**
 * Grants an entitlement with the member's own `licence:issue` scope: dated and
 * audited, written beside the pipeline's signed issuance. A refusal names the
 * server's reason verbatim.
 */
export function RaspLicenceGrantPanel() {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<LicenceGrantForm>(EMPTY_FORM);

  const grant = useMutation({
    mutationFn: (body: ApiRaspLicenceGrantRequest) =>
      RaspService.grantLicence(organizationId, body),
    onSuccess: () => {
      setForm(EMPTY_FORM);

      return queryClient.invalidateQueries({
        queryKey: raspSettingsKeys.licences(organizationId),
      });
    },
  });

  const onGrant = () => {
    const body = buildLicenceGrant(form);

    if (body) {
      grant.mutate(body);
    }
  };

  return (
    <RaspPanel
      title={akMT('rasp.settings.licensing.grant.title')}
      note={akMT('rasp.settings.licensing.grant.needs')}
    >
      <RaspPanelBody>
        <div className="flex flex-wrap items-end gap-4" data-test-rasp-licence-grant>
          {TEXT_FIELDS.map(({ field, label, placeholder }) => (
            <div key={field} className="flex w-60 flex-col gap-1">
              <AkLabel htmlFor={`rasp-licence-${field}`} size="small">
                {label()}
              </AkLabel>

              <AkInput
                id={`rasp-licence-${field}`}
                value={form[field]}
                maxLength={128}
                placeholder={placeholder()}
                onChange={(event) => setForm({ ...form, [field]: event.target.value })}
              />
            </div>
          ))}

          <div className="flex w-40 flex-col gap-1">
            <AkLabel id="rasp-licence-platform-label" size="small">
              {akMT('rasp.settings.licensing.grant.platform')}
            </AkLabel>

            <AkSelect
              value={form.platform}
              onValueChange={(platform) => setForm({ ...form, platform })}
            >
              <AkSelectTrigger aria-labelledby="rasp-licence-platform-label" className="h-9 w-full">
                <AkSelectValue />
              </AkSelectTrigger>

              <AkSelectContent position="popper">
                {LICENCE_PLATFORMS.map((platform) => (
                  <AkSelectItem key={platform} value={platform}>
                    {platform}
                  </AkSelectItem>
                ))}
              </AkSelectContent>
            </AkSelect>
          </div>

          <div className="flex w-40 flex-col gap-1">
            <AkLabel htmlFor="rasp-licence-ends" size="small">
              {akMT('rasp.settings.licensing.grant.endsOn')}
            </AkLabel>

            <AkInput
              id="rasp-licence-ends"
              type="date"
              value={form.endsOn}
              onChange={(event) => setForm({ ...form, endsOn: event.target.value })}
            />
          </div>

          <AkButton
            disabled={!form.account.trim()}
            loading={grant.isPending}
            onClick={onGrant}
            data-test-rasp-licence-grant-submit
          >
            {akMT('rasp.settings.licensing.grant.submit')}
          </AkButton>
        </div>

        {grant.isError && (
          <AkAlert variant="error" data-test-rasp-licence-grant-refused>
            <AkAlertDescription>{raspRefusalText(grant.error)}</AkAlertDescription>
          </AkAlert>
        )}

        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.settings.licensing.grant.note')}
        </AkTypography>
      </RaspPanelBody>
    </RaspPanel>
  );
}
