import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';

import { RaspService } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspIntegrationsKey } from '@/features/rasp/queries/integrations';

import { checkSplunk } from '../check-splunk';
import { EVERYTHING, isHttpsAddress, LONGEST, saveRefusalText } from '../utils';
import { FilterFields } from './filter-fields';
import { FormError } from './form-error';
import { SidePanel } from './side-panel';
import { TextField } from './text-field';

/** What is wrong with the address or the token. */
interface SplunkErrors {
  url?: string;
  token?: string;
}

/** The two steps. What was typed is kept between them, and dropped with the panel. */
function ConnectSteps({ onClose }: Readonly<{ onClose: () => void }>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [splunk, setSplunk] = useState({ url: '', token: '', index: '' });
  const [filters, setFilters] = useState(EVERYTHING);
  const [errors, setErrors] = useState<SplunkErrors>({});

  const typed = {
    url: splunk.url.trim(),
    token: splunk.token.trim(),
    index: splunk.index.trim(),
  };

  const check = useMutation({
    mutationFn: () => checkSplunk(organizationId, typed),
    onSuccess: () => setStep(2),
    gcTime: 0,
  });

  const connect = useMutation({
    mutationFn: () =>
      RaspService.createIntegration(organizationId, {
        ...filters,
        kind: 'splunk',
        name: 'Splunk',
        url: typed.url,
        secret: typed.token,
        index: typed.index,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: raspIntegrationsKey(organizationId) });
      akNotify.success(akMT('rasp.integrations.done.connected'));
      onClose();
      void navigate({ to: '/dashboard/rasp/integrations/splunk' });
    },
    gcTime: 0,
  });

  const change = (next: Partial<typeof splunk>) => {
    setSplunk((current) => ({ ...current, ...next }));

    setErrors((current) => ({
      url: 'url' in next ? undefined : current.url,
      token: 'token' in next ? undefined : current.token,
    }));

    check.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (step === 2) {
      connect.mutate();

      return;
    }

    const found: SplunkErrors = {
      url: isHttpsAddress(typed.url) ? undefined : akMT('rasp.integrations.form.errors.address'),
      token: typed.token ? undefined : akMT('rasp.integrations.form.errors.token'),
    };

    setErrors(found);

    if (!found.url && !found.token) {
      check.mutate();
    }
  };

  const refused = step === 1 ? check.error : connect.error;

  return (
    <form className="flex min-h-0 flex-1 flex-col" noValidate autoComplete="off" onSubmit={submit}>
      <AkDrawerBody className="flex flex-col gap-5">
        <AkTypography variant="body2" color="textSecondary">
          {akMT('rasp.integrations.form.step', { step })}
        </AkTypography>

        {step === 1 ? (
          <>
            <TextField
              label={akMT('rasp.integrations.form.splunkUrl')}
              placeholder={akMT('rasp.integrations.form.splunkUrlPlaceholder')}
              value={splunk.url}
              maxLength={LONGEST.address}
              error={errors.url}
              onChange={(url) => change({ url })}
            />

            <TextField
              label={akMT('rasp.integrations.form.token')}
              type="password"
              value={splunk.token}
              maxLength={LONGEST.token}
              error={errors.token}
              onChange={(token) => change({ token })}
            />

            <TextField
              label={akMT('rasp.integrations.form.index')}
              hint={akMT('rasp.integrations.form.indexHint')}
              value={splunk.index}
              maxLength={LONGEST.index}
              onChange={(index) => change({ index })}
            />
          </>
        ) : (
          <FilterFields
            filters={filters}
            initialApps={EVERYTHING.appIds}
            onChange={(next) => setFilters((current) => ({ ...current, ...next }))}
          />
        )}

        {refused && <FormError text={saveRefusalText(refused)} />}
      </AkDrawerBody>

      <AkDrawerFooter>
        <AkButton type="submit" loading={check.isPending || connect.isPending}>
          {step === 1
            ? akMT('rasp.integrations.form.proceed')
            : akMT('rasp.integrations.form.integrate')}
        </AkButton>

        {step === 2 && (
          <AkButton type="button" variant="outlined" color="neutral" onClick={() => setStep(1)}>
            {akMT('rasp.integrations.form.back')}
          </AkButton>
        )}

        <AkButton type="button" variant="outlined" color="neutral" onClick={onClose}>
          {akMT('cancel')}
        </AkButton>
      </AkDrawerFooter>
    </form>
  );
}

/**
 * The panel that connects Splunk: its address and token, which Splunk is asked
 * about, and then what it gets. Splunk's page opens once it is connected.
 *
 * @param props.isOpen - Whether it is open.
 * @param props.onClose - Called when it is done, or closed without connecting.
 */
export const SplunkConnect = ({
  isOpen,
  onClose,
}: Readonly<{ isOpen: boolean; onClose: () => void }>) => (
  <SidePanel isOpen={isOpen} title={akMT('rasp.integrations.form.connectTitle')} onClose={onClose}>
    <ConnectSteps onClose={onClose} />
  </SidePanel>
);
