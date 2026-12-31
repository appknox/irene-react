import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawerBody } from '@irene/ui/ak-drawer';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspThreatEventDetail } from '@irene/api/services/rasp';

import {
  describeEvidence,
  osName,
  RASP_RESPONSE_STATUS,
  raspDetectionName,
} from '@/features/rasp/pages/threats/utils';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';

import { useThreatsSearch } from '../use-threats-search';
import { DetailsSection, DeviceEvents } from './details-parts';
import { SeverityPill } from './severity-pill';

/** The message exactly as the phone sent it, shown when asked for. */
function EventRecord({ record }: Readonly<{ record: Record<string, unknown> }>) {
  const [isShown, setIsShown] = useState(false);

  return (
    <DetailsSection
      title={akMT('rasp.threats.drawer.record')}
      action={
        <AkButton
          variant="text"
          size="sm"
          aria-expanded={isShown}
          onClick={() => setIsShown((shown) => !shown)}
        >
          {isShown ? akMT('rasp.threats.drawer.hide') : akMT('rasp.threats.drawer.viewJson')}
        </AkButton>
      }
    >
      {isShown && (
        <pre
          className="overflow-x-auto rounded-md bg-divider p-3 font-mono text-sm"
          data-test-rasp-event-record
        >
          {JSON.stringify(record, null, 2)}
        </pre>
      )}
    </DetailsSection>
  );
}

/**
 * Everything known about one event.
 *
 * @param props.event - The event, with the phone's own message.
 */
export function EventDetails({ event }: Readonly<{ event: ApiRaspThreatEventDetail }>) {
  const { ofApp, openDrawer } = useThreatsSearch();
  const none = akMT('rasp.common.none');

  const detection = [
    {
      id: 'response',
      label: akMT('rasp.threats.drawer.response'),
      value: (
        <RaspStatusChip
          status={RASP_RESPONSE_STATUS[event.response]}
          label={akMT(`rasp.threats.response.${event.response}`)}
        />
      ),
    },
    {
      id: 'evidence',
      label: akMT('rasp.threats.drawer.evidence'),
      value: describeEvidence(event.evidence) || akMT('rasp.threats.drawer.noEvidence'),
    },
    ...(ofApp ? [] : [{ id: 'app', label: akMT('rasp.threats.drawer.app'), value: event.appId }]),
    {
      id: 'appVersion',
      label: akMT('rasp.threats.drawer.appVersion'),
      value: event.appVersion ?? none,
    },
    {
      id: 'policy',
      label: akMT('rasp.threats.drawer.policy'),
      value:
        event.policyVersion === null
          ? none
          : akMT('rasp.threats.drawer.policyVersion', { version: event.policyVersion }),
    },
    {
      id: 'detectedAt',
      label: akMT('rasp.threats.drawer.detectedAt'),
      value: <RaspTimestamp iso={event.detectedAt} withRelative={false} />,
    },
    { id: 'eventId', label: akMT('rasp.threats.drawer.eventId'), value: event.eventId },
    ...(event.supportCode
      ? [
          {
            id: 'supportCode',
            label: akMT('rasp.threats.drawer.supportCode'),
            value: event.supportCode,
          },
        ]
      : []),
  ];

  return (
    <AkDrawerBody className="flex flex-col gap-5">
      <div className="flex flex-col items-start gap-2">
        <AkTypography tag="h2" variant="h5" breakWord>
          {raspDetectionName(event.detection)}
        </AkTypography>

        <SeverityPill severity={event.severity} />

        <RaspTimestamp iso={event.receivedAt} />
      </div>

      <DetailsSection title={akMT('rasp.threats.drawer.detectionFacts')}>
        <RaspKeyValues rows={detection} />
      </DetailsSection>

      <DetailsSection
        title={akMT('rasp.threats.drawer.deviceFacts')}
        action={
          <AkButton variant="text" size="sm" onClick={() => openDrawer({ device: event.deviceId })}>
            {akMT('rasp.threats.drawer.viewDevice')}
          </AkButton>
        }
      >
        <RaspKeyValues
          rows={[
            {
              id: 'installId',
              label: akMT('rasp.threats.drawer.installId'),
              value: event.installId,
            },
            { id: 'model', label: akMT('rasp.threats.drawer.model'), value: event.model ?? none },
            {
              id: 'os',
              label: akMT('rasp.threats.drawer.os'),
              value: osName(event.platform, event.osVersion) ?? none,
            },
          ]}
        />
      </DetailsSection>

      <DetailsSection title={akMT('rasp.threats.drawer.otherEvents')}>
        <DeviceEvents device={event.deviceId} except={event.id} />
      </DetailsSection>

      <EventRecord record={event.record} />
    </AkDrawerBody>
  );
}
