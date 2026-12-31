import { useMutation, useQueryClient } from '@tanstack/react-query';

import { RaspService, type ApiRaspThreatDevice } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody, AkDrawerFooter } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { useRaspCan } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RaspInstallRequestNotice } from '@/features/rasp/pages/installs/components/installs-request-notice';
import { osName, raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspInstallsKeys } from '@/features/rasp/queries/installs';
import { formatRaspCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { DetailsSection, DeviceEvents } from './details-parts';
import { SeverityPill } from './severity-pill';

/**
 * Asks for the device to be blocked or unblocked. rasp-api changes neither at
 * once: it opens a request that a different member decides, so the button says
 * "Request" and the device keeps its standing until then.
 */
function useBlockRequest(device: ApiRaspThreatDevice) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      device.blocked
        ? RaspService.restoreInstall(organizationId, device.id)
        : RaspService.revokeInstall(organizationId, device.id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: raspInstallsKeys.approvals(organizationId) }),
  });
}

/**
 * Everything known about one device, and the way to have it blocked.
 *
 * @param props.device - The device.
 */
export function DeviceDetails({ device }: Readonly<{ device: ApiRaspThreatDevice }>) {
  const { ofApp } = useThreatsSearch();
  const canBlock = useRaspCan('installs:write');
  const request = useBlockRequest(device);
  const none = akMT('rasp.common.none');

  const facts = [
    {
      id: 'risk',
      label: akMT('rasp.threats.drawer.risk'),
      value: akMT('rasp.threats.drawer.riskOf', { risk: device.risk }),
    },
    {
      id: 'sessionRisk',
      label: akMT('rasp.threats.drawer.sessionRisk'),
      value:
        device.sessionRisk === null
          ? none
          : akMT('rasp.threats.drawer.riskOf', { risk: device.sessionRisk }),
    },
    ...(ofApp ? [] : [{ id: 'app', label: akMT('rasp.threats.drawer.app'), value: device.appId }]),
    {
      id: 'appVersion',
      label: akMT('rasp.threats.drawer.appVersion'),
      value: device.appVersion ?? none,
    },
    {
      id: 'topDetection',
      label: akMT('rasp.threats.drawer.topDetection'),
      value: raspDetectionName(device.topDetection),
    },
    {
      id: 'events',
      label: akMT('rasp.threats.drawer.eventsCount'),
      value: formatRaspCount(device.events),
    },
    {
      id: 'firstSeen',
      label: akMT('rasp.threats.drawer.firstSeen'),
      value: <RaspTimestamp iso={device.firstSeenAt} withRelative={false} />,
    },
    {
      id: 'lastSeen',
      label: akMT('rasp.threats.drawer.lastSeen'),
      value: <RaspTimestamp iso={device.lastSeenAt} withRelative={false} />,
    },
  ];

  return (
    <>
      <AkDrawerBody className="flex flex-col gap-5">
        <RaspInstallRequestNotice request={request} />

        <div className="flex flex-col items-start gap-2">
          <AkTypography tag="h2" variant="h5" breakWord className="font-mono">
            {device.installId}
          </AkTypography>

          <span className="flex gap-2">
            <SeverityPill severity={device.severity} />

            {device.blocked && (
              <RaspStatusChip status="blocked" label={akMT('rasp.threats.devices.blocked')} />
            )}
          </span>

          <AkTypography variant="body2" color="textSecondary">
            {[device.model, osName(device.platform, device.osVersion)]
              .filter(Boolean)
              .join(' · ') || none}
          </AkTypography>
        </div>

        <DetailsSection title={akMT('rasp.threats.drawer.deviceFacts')}>
          <RaspKeyValues rows={facts} />
        </DetailsSection>

        <DetailsSection title={akMT('rasp.threats.drawer.events')}>
          <DeviceEvents device={device.id} />
        </DetailsSection>
      </AkDrawerBody>

      {canBlock && (
        <AkDrawerFooter>
          <AkButton
            variant="outlined"
            color="neutral"
            disabled={request.isPending || request.isSuccess}
            onClick={() => request.mutate()}
          >
            {device.blocked
              ? akMT('rasp.threats.drawer.unblock')
              : akMT('rasp.threats.drawer.block')}
          </AkButton>
        </AkDrawerFooter>
      )}
    </>
  );
}
