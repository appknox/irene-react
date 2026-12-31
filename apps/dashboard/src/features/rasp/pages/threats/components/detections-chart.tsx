import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ApiRaspThreatChart } from '@irene/api/services/rasp';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { describeBucket } from '@/features/rasp/pages/threats/utils';
import { raspThreatChartOptions } from '@/features/rasp/queries/threats';

import { useThreatsSearch } from '../use-threats-search';
import { SeverityChart } from './severity-chart';
import { StackedChartSkeleton } from './stacked-chart';
import { ThreatCard } from './threat-card';

/** How many bars share one label below the axis: every 3 hours, every day, or every 4th day. */
const labelEvery = ({ bucketHours, buckets }: ApiRaspThreatChart) => {
  if (bucketHours === 1) {
    return 3;
  }

  return buckets.length > 7 ? 4 : 1;
};

/** The policies published during one bar's hour or day, a line each. */
const policiesIn = ({ policies, bucketHours }: ApiRaspThreatChart, start: string) => {
  const from = dayjs(start);
  const to = from.add(bucketHours, 'hour');

  return policies
    .filter(({ publishedAt }) => {
      const at = dayjs(publishedAt);

      return !at.isBefore(from) && at.isBefore(to);
    })
    .map(({ version, appId }) => akMT('rasp.threats.chart.policy', { version, app: appId }));
};

/**
 * The detections of the range by severity, per hour of a day or per day.
 *
 * @param props.actions - Controls beside the heading, such as the range.
 */
export function DetectionsChart({ actions }: Readonly<{ actions?: ReactNode }>) {
  const { scope } = useThreatsSearch();
  const chart = useQuery(raspThreatChartOptions(useRaspOrganizationId(), scope));

  return (
    <ThreatCard
      title={akMT('rasp.threats.chart.title')}
      actions={actions}
      query={chart}
      loadingLabel={akMT('rasp.threats.chart.loading')}
      skeleton={<StackedChartSkeleton />}
    >
      {(data) => (
        <SeverityChart
          buckets={data.buckets}
          labelEvery={labelEvery(data)}
          describe={({ start }) => ({
            ...describeBucket(start, data.bucketHours),
            lines: policiesIn(data, start),
          })}
        />
      )}
    </ThreatCard>
  );
}
