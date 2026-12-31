import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState } from '@/features/rasp/components/rasp-states';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspAppOverviewOptions, raspAppSettingsOptions } from '@/features/rasp/queries/apps';

import { AppKeys } from './components/app-keys';
import { ProtectedVia } from './components/protected-via';
import { Telemetry } from './components/telemetry';

/** The two cards of settings, headed, while what they hold is read. */
const SettingsSkeleton = () => (
  <div role="status" className="flex flex-col gap-4">
    <span className="sr-only">{akMT('rasp.apps.settings.loading')}</span>

    {[akMT('rasp.apps.settings.via.title'), akMT('rasp.apps.settings.telemetry.title')].map(
      (title) => (
        <RaspPanel key={title} title={title}>
          <RaspPanelBody>
            <AkSkeleton className="h-11 w-full" />

            <AkSkeleton className="h-11 w-full" />
          </RaspPanelBody>
        </RaspPanel>
      )
    )}
  </div>
);

/**
 * An app's Settings tab: how it is protected, what is kept of its detections,
 * and the keys its pipeline builds with. Every setting is saved as it is moved.
 *
 * @param props.appId - The app.
 */
export function RaspAppSettings({ appId }: Readonly<{ appId: string }>) {
  const organizationId = useRaspOrganizationId();
  const canChange = useRaspCan('enrollments:write');
  const settings = useQuery(raspAppSettingsOptions(organizationId, appId));
  const overview = useQuery(raspAppOverviewOptions(organizationId, appId));

  return (
    <>
      {settings.isPending && <SettingsSkeleton />}

      {settings.isError && !settings.data && (
        <RaspErrorState error={settings.error} onRetry={() => void settings.refetch()} />
      )}

      {settings.data && (
        <>
          <ProtectedVia
            appId={appId}
            settings={settings.data}
            path={overview.data?.app.path}
            canChange={canChange}
          />

          <Telemetry appId={appId} settings={settings.data} canChange={canChange} />
        </>
      )}

      <AppKeys appId={appId} canChange={canChange} />
    </>
  );
}
