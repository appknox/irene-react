import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  RASP_DELIVERY_STATUSES,
  type ApiRaspIntegrationRow,
  type ApiRaspIntegrationSummary,
} from '@irene/api/services/rasp';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';

import {
  FigureCells,
  type ThreatFigure,
} from '@/features/rasp/pages/threats/components/figure-cells';

import {
  StackedChart,
  StackedChartSkeleton,
} from '@/features/rasp/pages/threats/components/stacked-chart';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { ThreatCard } from '@/features/rasp/pages/threats/components/threat-card';
import { formatThreatTime } from '@/features/rasp/pages/threats/utils';
import { raspIntegrationSummaryOptions } from '@/features/rasp/queries/integrations';
import { formatRaspCompactCount } from '@/features/rasp/utils/format';
import { formatRelativeTime } from '@/utils/relative-time';

import { DELIVERY_FILL, splitAddress, summaryBars } from '../utils';
import { SamplePanel } from './sample-panel';

/** How many of the chart's two-hour bars share a label. */
const LABEL_EVERY = 2;

/** The four figures; without a summary they are the labels alone. */
function figuresOf(summary?: ApiRaspIntegrationSummary): ThreatFigure[] {
  const last = summary?.lastDeliveredAt;

  return [
    ...RASP_DELIVERY_STATUSES.map((status) => ({
      id: status,
      label: akMT(`rasp.integrations.summary.${status}`),
      value: summary && formatRaspCompactCount(summary[status]),
      note: akMT(`rasp.integrations.summary.${status}Note`),
    })),
    {
      id: 'lastDelivery',
      label: akMT('rasp.integrations.summary.lastDelivery'),
      value: summary && (last ? formatRelativeTime(last) : akMT('rasp.integrations.summary.never')),
      note: last ? formatThreatTime(last) : akMT('rasp.integrations.summary.neverNote'),
    },
  ];
}

/** The settings, without the token or the secret, which are never read back. */
function settingsOf(integration: ApiRaspIntegrationRow) {
  const { kind, url, index, appIds, minSeverity, includeIds } = integration;
  const { host, path } = splitAddress(url);

  return [
    {
      id: 'address',
      label: akMT('rasp.integrations.settings.address'),
      value: (
        <>
          {host}
          <wbr />
          {path}
        </>
      ),
    },
    ...(kind === 'splunk'
      ? [
          {
            id: 'index',
            label: akMT('rasp.integrations.settings.index'),
            value: index || akMT('rasp.integrations.settings.noIndex'),
          },
        ]
      : []),
    {
      id: 'events',
      label: akMT('rasp.integrations.settings.events'),
      value: akMT('rasp.integrations.settings.detections'),
    },
    {
      id: 'apps',
      label: akMT('rasp.integrations.settings.apps'),
      value: appIds.length > 0 ? appIds.join(', ') : akMT('rasp.reports.allApps'),
    },
    {
      id: 'severity',
      label: akMT('rasp.integrations.settings.severity'),
      value: akMT(`rasp.integrations.severity.${minSeverity}`),
    },
    {
      id: 'ids',
      label: akMT('rasp.integrations.settings.ids'),
      value: includeIds
        ? akMT('rasp.integrations.settings.included')
        : akMT('rasp.integrations.settings.leftOut'),
    },
  ];
}

/**
 * What became of an integration's events in the last 24 hours, and its settings.
 *
 * @param props.integration - The integration.
 */
export function IntegrationOverview({
  integration,
}: Readonly<{ integration: ApiRaspIntegrationRow }>) {
  const summary = useQuery(raspIntegrationSummaryOptions(useRaspOrganizationId(), integration.id));
  const [isSampleOpen, setIsSampleOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <ThreatCard
        title={akMT('rasp.integrations.summary.title')}
        query={summary}
        loadingLabel={akMT('rasp.integrations.summary.loading')}
        skeleton={<FigureCells figures={figuresOf()} />}
      >
        {(data) => <FigureCells figures={figuresOf(data)} />}
      </ThreatCard>

      <ThreatCard
        title={akMT('rasp.integrations.chart.title')}
        query={summary}
        loadingLabel={akMT('rasp.integrations.summary.loading')}
        skeleton={<StackedChartSkeleton />}
      >
        {({ slots }) => (
          <StackedChart
            series={RASP_DELIVERY_STATUSES.map((status) => ({
              id: status,
              label: akMT(`rasp.integrations.deliveries.statuses.${status}`),
              fill: DELIVERY_FILL[status],
            }))}
            bars={summaryBars(slots)}
            labelEvery={LABEL_EVERY}
            describeBar={(bar) => akMT('rasp.integrations.chart.bar', bar)}
          />
        )}
      </ThreatCard>

      <RaspPanel
        title={akMT('rasp.integrations.settings.title')}
        actions={
          <AkButton
            variant="outlined"
            color="neutral"
            size="sm"
            onClick={() => setIsSampleOpen(true)}
          >
            {akMT('rasp.integrations.settings.viewSample')}
          </AkButton>
        }
      >
        <RaspPanelBody>
          <RaspKeyValues rows={settingsOf(integration)} />
        </RaspPanelBody>
      </RaspPanel>

      <SamplePanel
        isOpen={isSampleOpen}
        integrationId={integration.id}
        onClose={() => setIsSampleOpen(false)}
      />
    </div>
  );
}
