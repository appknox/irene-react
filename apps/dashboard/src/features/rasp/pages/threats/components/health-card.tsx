import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import type { ApiRaspThreatHealth } from '@irene/api/services/rasp';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspThreatHealthOptions } from '@/features/rasp/queries/threats';
import { formatRaspCompactCount, formatRaspCount } from '@/features/rasp/utils/format';

import { useThreatsSearch } from '../use-threats-search';
import { FigureCells, type ThreatFigure } from './figure-cells';
import { ThreatCard } from './threat-card';

/** A figure, or that nothing reports it. */
const known = (value: number | null, say: (value: number) => string) =>
  value === null ? akMT('rasp.threats.summary.unknown') : say(value);

const percent = (value: number) => akMT('rasp.threats.percent', { value: Math.round(value) });

/** The four figures; without an answer they are the labels alone. */
const figuresOf = (health?: ApiRaspThreatHealth): ThreatFigure[] => [
  {
    id: 'reporting',
    label: akMT('rasp.threats.health.reporting'),
    value: health && formatRaspCompactCount(health.installsReporting),
    note:
      health &&
      akMT('rasp.threats.health.reportingNote', {
        total: formatRaspCount(health.installsRegistered),
      }),
  },
  {
    id: 'started',
    label: akMT('rasp.threats.health.started'),
    value: health && known(health.startedCleanlyShare, percent),
    note: health?.startedCleanlyShare === null ? akMT('rasp.threats.health.startedNote') : '',
  },
  {
    id: 'policy',
    label: akMT('rasp.threats.health.policy'),
    value: health && known(health.policyFetchedShare, percent),
    note: health?.policyFetchedShare === null ? akMT('rasp.threats.health.policyNote') : '',
  },
  {
    id: 'quiet',
    label: akMT('rasp.threats.health.quiet'),
    value: health && known(health.goneQuiet, formatRaspCompactCount),
    note: health?.goneQuiet === null ? akMT('rasp.threats.health.quietNote') : '',
  },
];

/** How the installs themselves did in the last 24 hours. */
export function HealthCard() {
  const { scope } = useThreatsSearch();
  const health = useQuery(raspThreatHealthOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.health.title')}
      note={akMT('rasp.threats.last24Hours')}
      query={health}
      loadingLabel={akMT('rasp.threats.health.loading')}
      skeleton={<FigureCells figures={figuresOf()} />}
    >
      {(data) => <FigureCells figures={figuresOf(data)} />}
    </ThreatCard>
  );
}
