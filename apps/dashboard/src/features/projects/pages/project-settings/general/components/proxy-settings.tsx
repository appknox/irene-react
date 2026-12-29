import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ProfileService, type ApiProxySettings } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkToggle } from '@irene/ui/ak-toggle';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  projectSettingsKeys,
  proxySettingsOptions,
} from '@/features/projects/queries/project-settings';

import { proxyValidationError } from '@/features/projects/pages/project-settings/utils/proxy';

/** Whether a host and a port are both held, which is what makes a proxy usable. */
const isCompleteProxy = (host: string, port: string) => host.trim() !== '' && port.trim() !== '';

interface ProxySettingsProps {
  profileId: number | string;
}

/**
 * The proxy a project's dynamic scans are routed through.
 *
 * The host and port are edited together and saved by one control, because
 * neither is a proxy on its own. Saving with both emptied clears the proxy
 * rather than storing an empty one, which is how it is removed.
 *
 * The switch appears once the fields hold a valid host and port, saved or not:
 * turning it on saves what is typed along with the new state.
 *
 * @param props.profileId - The project's active profile, which the proxy is stored against.
 */
export function ProxySettings({ profileId }: Readonly<ProxySettingsProps>) {
  const queryClient = useQueryClient();
  const { data: proxy } = useQuery(proxySettingsOptions(profileId));

  // Null until the reader types, so the fields fall back to the saved proxy.
  const [typedHost, setTypedHost] = useState<string | null>(null);
  const [typedPort, setTypedPort] = useState<string | null>(null);

  const host = typedHost ?? proxy?.host ?? '';
  const port = typedPort ?? proxy?.port ?? '';

  const cacheProxy = (next: Partial<ApiProxySettings>) => {
    queryClient.setQueryData<ApiProxySettings>(projectSettingsKeys.proxy(profileId), (current) =>
      current === undefined ? current : { ...current, ...next }
    );

    // Hands the fields back to the saved proxy, which now holds what was written.
    setTypedHost(null);
    setTypedPort(null);
  };

  const saveProxy = useMutation({
    mutationFn: (settings: { host: string; port: string; enabled: boolean }) =>
      ProfileService.updateProxySettings(profileId, settings),

    onSuccess: (savedSettings) => cacheProxy(savedSettings),
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const clearProxy = useMutation({
    mutationFn: () => ProfileService.deleteProxySettings(profileId),
    onSuccess: () => cacheProxy({ host: '', port: '', enabled: false }),
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  const isSaving = saveProxy.isPending || clearProxy.isPending;

  const saveTypedProxy = () => {
    // Emptying both is how the proxy is removed; emptying one of them is not a proxy.
    if (host.trim() === '' && port.trim() === '') {
      clearProxy.mutate(undefined, {
        onSuccess: () => akNotify.success(akMT('proxySettingsSaved')),
      });

      return;
    }

    const validationError = proxyValidationError(host, port);

    if (validationError !== undefined) {
      akNotify.error(validationError);

      return;
    }

    saveProxy.mutate(
      { host: host.trim(), port: port.trim(), enabled: proxy?.enabled ?? false },
      { onSuccess: () => akNotify.success(akMT('proxySettingsSaved')) }
    );
  };

  const toggleProxy = (enabled: boolean) => {
    saveProxy.mutate(
      { host: host.trim(), port: port.trim(), enabled },
      {
        onSuccess: () => {
          const stateLabel = enabled ? akMT('on') : akMT('off');

          akNotify.info(`${akMT('proxyTurned')}${stateLabel.toLocaleUpperCase()}`);
        },
      }
    );
  };

  return (
    <div className="flex flex-col gap-3.5" data-test-proxy-settings>
      <div className="flex w-fit items-center gap-2.5">
        <AkInput
          value={host}
          onChange={(event) => setTypedHost(event.target.value)}
          placeholder={akMT('host')}
          aria-label={akMT('host')}
          wrapperClassName="w-62.5"
          data-test-proxy-settings-host
        />

        <AkInput
          type="number"
          value={port}
          onChange={(event) => setTypedPort(event.target.value)}
          placeholder={akMT('port')}
          aria-label={akMT('port')}
          wrapperClassName="w-30"
          data-test-proxy-settings-port
        />

        <AkButton
          variant="outlined"
          className="h-8.5"
          onClick={saveTypedProxy}
          disabled={isSaving}
          loading={isSaving}
          data-test-proxy-settings-save
        >
          {akMT('save')}
        </AkButton>
      </div>

      {isCompleteProxy(host, port) && proxyValidationError(host, port) === undefined && (
        <label className="flex w-fit items-center" data-test-proxy-settings-toggle-label>
          <AkToggle
            size="small"
            checked={proxy?.enabled ?? false}
            disabled={isSaving}
            onCheckedChange={toggleProxy}
            data-test-proxy-settings-toggle
          />

          <AkTypography fontWeight="medium">{akMT('proxyEnable')}</AkTypography>
        </label>
      )}
    </div>
  );
}
