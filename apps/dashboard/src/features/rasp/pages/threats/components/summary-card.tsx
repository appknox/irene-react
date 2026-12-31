import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspThreatSummary, RaspThreatRange } from '@irene/api/services/rasp';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { threatChange } from '@/features/rasp/pages/threats/utils';
import { raspThreatSummaryOptions } from '@/features/rasp/queries/threats';
import { formatRaspCompactCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { FigureCells, type ThreatFigure } from './figure-cells';
import { ThreatCard } from './threat-card';

/** A share, or that it is not known. */
const shareOf = (value: number | null) =>
  value === null
    ? akMT('rasp.threats.summary.unknown')
    : akMT('rasp.threats.percent', { value: Math.round(value) });

/** The five figures; without a summary they are the labels alone. */
function figuresOf(summary?: ApiRaspThreatSummary): ThreatFigure[] {
  const before = summary?.previous;

  return [
    {
      id: 'detections',
      label: akMT('rasp.threats.summary.detections'),
      value: summary && formatRaspCompactCount(summary.detections),
      note: akMT('rasp.threats.summary.detectionsNote'),
      change: summary && threatChange(summary.detections, before?.detections),
    },
    {
      id: 'devices',
      label: akMT('rasp.threats.summary.devices'),
      value: summary && formatRaspCompactCount(summary.devicesAffected),
      note:
        summary?.installsAffectedShare == null
          ? akMT('rasp.threats.summary.devicesNoteUnknown')
          : akMT('rasp.threats.summary.devicesNote', { share: summary.installsAffectedShare }),
      change: summary && threatChange(summary.devicesAffected, before?.devicesAffected),
    },
    {
      id: 'newDevices',
      label: akMT('rasp.threats.summary.newDevices'),
      value: summary && formatRaspCompactCount(summary.newDevices),
      note: akMT('rasp.threats.summary.newDevicesNote'),
      change: summary && threatChange(summary.newDevices, before?.newDevices),
    },
    {
      id: 'blocked',
      label: akMT('rasp.threats.summary.blocked'),
      value: summary && shareOf(summary.blockedShare),
      note: akMT('rasp.threats.summary.blockedNote'),
      change:
        summary &&
        threatChange(summary.blockedShare, before?.blockedShare, {
          isShare: true,
          isMoreBetter: true,
        }),
    },
    {
      id: 'policy',
      label: akMT('rasp.threats.summary.policy'),
      value: summary && shareOf(summary.latestPolicyShare),
      note: akMT('rasp.threats.summary.policyNote'),
    },
  ];
}

/** What the changes are measured against, or that there is nothing to measure against yet. */
const footnoteOf = (range: RaspThreatRange, summary: ApiRaspThreatSummary) =>
  summary.previous
    ? akMT(`rasp.threats.summary.changeAgainst.${range}`)
    : akMT('rasp.threats.summary.changeNone');

/** The five figures of the range, each against the period before. */
export function SummaryCard() {
  const { scope, range } = useThreatsSearch();
  const summary = useQuery(raspThreatSummaryOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.summary.title')}
      note={akMT(`rasp.threats.lastRange.${range}`)}
      query={summary}
      loadingLabel={akMT('rasp.threats.summary.loading')}
      skeleton={
        <>
          <FigureCells figures={figuresOf()} />

          <div className="h-9.5 border-t border-border" />
        </>
      }
    >
      {(data) => (
        <>
          <FigureCells figures={figuresOf(data)} />

          <AkTypography
            variant="body2"
            color="textSecondary"
            className="border-t border-border px-4 py-2"
          >
            {footnoteOf(range, data)}
          </AkTypography>
        </>
      )}
    </ThreatCard>
  );
}
