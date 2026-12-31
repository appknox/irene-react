import { RASP_THREAT_SEVERITIES, type ApiRaspThreatBucket } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { SEVERITY_FILL } from '@/features/rasp/pages/threats/utils';

import { StackedChart, type ChartBarData } from './stacked-chart';

/** Props for `SeverityChart`. */
interface SeverityChartProps {
  buckets: ApiRaspThreatBucket[];
  labelEvery?: number;
  describe: (
    bucket: ApiRaspThreatBucket,
    at: number
  ) => Pick<ChartBarData, 'label' | 'span' | 'lines'>;
}

/**
 * Detections over time as bars stacked by severity, Critical at the bottom.
 *
 * @param props.buckets - The bars, oldest first.
 * @param props.labelEvery - How many bars share one label below the axis.
 * @param props.describe - Names a bar, and adds lines to its counts.
 */
export const SeverityChart = ({ buckets, labelEvery, describe }: Readonly<SeverityChartProps>) => (
  <StackedChart
    labelEvery={labelEvery}
    describeBar={(bar) => akMT('rasp.threats.chart.bar', bar)}
    series={RASP_THREAT_SEVERITIES.map((severity) => ({
      id: severity,
      label: akMT(`rasp.common.severity.${severity}`),
      fill: SEVERITY_FILL[severity],
    }))}
    bars={buckets.map((bucket, at) => ({
      id: bucket.start,
      counts: Object.fromEntries(
        RASP_THREAT_SEVERITIES.map((severity) => [severity, bucket[severity]])
      ),
      ...describe(bucket, at),
    }))}
  />
);
