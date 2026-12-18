import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspSdkIntegrationRow } from '@irene/api/services/rasp';

import { RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSdkBundleOptions } from '@/features/rasp/queries/settings';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/**
 * The public bundle of one registered release, to paste into the Android
 * SDK's configuration. It holds public keys and pins only, never a reusable
 * device or tenant credential, and the page says so.
 *
 * @param props.release - The release whose bundle to show.
 */
export function RaspSdkBundle({ release }: Readonly<{ release: ApiRaspSdkIntegrationRow }>) {
  const organizationId = useRaspOrganizationId();
  const bundle = useQuery(raspSdkBundleOptions(organizationId, release.id));

  return (
    <RaspPanelBody className="border-t border-border">
      <AkTypography tag="h3" variant="subtitle2">
        {akMT('rasp.settings.sdk.bundleTitle', { app: release.appId })}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('rasp.settings.sdk.bundleHint')}
      </AkTypography>

      {bundle.isPending && <RaspLoadingState rows={2} />}

      {bundle.isError && (
        <AkAlert variant="error">
          <AkAlertDescription>
            {akMT('rasp.settings.sdk.bundleUnavailable', {
              reason: raspRefusalText(bundle.error),
            })}
          </AkAlertDescription>
        </AkAlert>
      )}

      {bundle.isSuccess && (
        <pre
          className="
            overflow-x-auto rounded-sm border border-border bg-background-subtle p-3 font-mono
            text-sm break-words whitespace-pre-wrap
          "
          data-test-rasp-sdk-bundle-json
        >
          {JSON.stringify(bundle.data, null, 2)}
        </pre>
      )}
    </RaspPanelBody>
  );
}
