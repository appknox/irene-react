import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEventRow } from '@irene/api/services/rasp';

import {
  RaspSeverityChip,
  RaspStatusChip,
  RaspTag,
} from '@/features/rasp/components/rasp-status-chip';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';

import { raspReactionOf } from '../utils';

/**
 * A value set in the monospace face, broken anywhere so it fits the panel.
 *
 * @param props.children - The id or version.
 */
function Mono({ children }: Readonly<{ children: string }>) {
  return <span className="font-mono break-all">{children}</span>;
}

/**
 * The facts of one event, in the order an investigation reads them.
 *
 * @param event - The event.
 * @returns The rows of the list.
 */
const detailRows = (event: ApiRaspEventRow) => [
  { id: 'event', label: akMT('rasp.threats.detail.event'), value: <Mono>{event.eventId}</Mono> },
  { id: 'app', label: akMT('rasp.threats.detail.app'), value: <Mono>{event.appId}</Mono> },
  {
    id: 'provider',
    label: akMT('rasp.threats.detail.provider'),
    value: <Mono>{event.providerId ?? akMT('rasp.common.none')}</Mono>,
  },
  {
    id: 'install',
    label: akMT('rasp.threats.detail.install'),
    value: <Mono>{event.installId}</Mono>,
  },
  {
    id: 'build',
    label: akMT('rasp.threats.detail.buildOs'),
    value: <Mono>{`${event.buildId} · ${event.osVersion}`}</Mono>,
  },
  {
    id: 'risk',
    label: akMT('rasp.threats.detail.riskScore'),
    value: event.agreement
      ? akMT('rasp.threats.detail.riskWithAgreement', {
          score: event.riskScore,
          agreement: event.agreement,
        })
      : akMT('rasp.threats.detail.risk', { score: event.riskScore }),
  },
  {
    id: 'confidence',
    label: akMT('rasp.threats.detail.confidence'),
    value: event.confidence ?? akMT('rasp.common.none'),
  },
  {
    id: 'time',
    label: akMT('rasp.threats.detail.time'),
    value: <RaspTimestamp iso={event.timestamp} />,
  },
];

/**
 * The event chosen in the stream: its threat, severity and the reaction the
 * policy applied on the device, its facts, and its evidence exactly as the wire
 * schema redacted it.
 *
 * @param props.event - The event shown, undefined when there is none to show.
 */
export function RaspEventDetail({ event }: Readonly<{ event: ApiRaspEventRow | undefined }>) {
  if (!event) {
    return (
      <RaspPanel title={akMT('rasp.threats.detail.title')}>
        <RaspEmptyState title={akMT('rasp.threats.detail.nothingSelected')} />
      </RaspPanel>
    );
  }

  const reaction = raspReactionOf(event.action);

  const evidence = JSON.stringify(
    { evidence: event.evidence ?? {}, sourceId: event.eventId, seq: event.seq },
    null,
    2
  );

  return (
    <RaspPanel
      title={akMT('rasp.threats.detail.title')}
      actions={<RaspTag label={event.threatId} mono />}
    >
      <RaspPanelBody>
        <div className="flex flex-wrap items-center gap-2">
          <RaspSeverityChip severity={event.severity} />

          <RaspStatusChip {...reaction} />
        </div>

        <AkTypography variant="body2" color="textSecondary" data-test-rasp-event-reaction>
          {akMT('rasp.threats.detail.applied', { reaction: event.action.toLowerCase() })}
        </AkTypography>

        <RaspKeyValues rows={detailRows(event)} />

        <div className="flex flex-col gap-2">
          <AkTypography tag="h3" variant="subtitle2">
            {akMT('rasp.threats.detail.evidence')}
          </AkTypography>

          <pre
            className="
              overflow-x-auto rounded-md border border-border bg-background-subtle p-3 font-mono
              text-sm
            "
            data-test-rasp-event-evidence
          >
            {evidence}
          </pre>

          <AkTypography variant="body2" color="textSecondary">
            {akMT('rasp.threats.detail.evidenceNote')}
          </AkTypography>
        </div>
      </RaspPanelBody>
    </RaspPanel>
  );
}
