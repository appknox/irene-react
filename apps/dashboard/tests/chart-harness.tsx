import { useState } from 'react';

import { ChartView } from '@/features/reports/components/chart/chart-view';

import type {
  ApiReportChart,
  ApiReportRow,
  ApiSavedChartSettings,
  ApiSavedReportColumn,
} from '@irene/api/services/saved-report';

/** What a chart test draws, and anything saved for it. */
export interface ChartHarnessProps {
  chart: ApiReportChart;
  rows: ApiReportRow[];
  columns: ApiSavedReportColumn[];
  saved?: ApiSavedChartSettings | null;
  reportTitle?: string;
}

/** The chart as the report page holds it: its saved settings and whether Customize is open. */
export function ChartHarness({ saved = null, ...props }: Readonly<ChartHarnessProps>) {
  const [settings, setSettings] = useState(saved);
  const [isCustomizeOpen, setCustomizeOpen] = useState(false);

  return (
    <ChartView
      {...props}
      saved={settings}
      onSavedChange={setSettings}
      isCustomizeOpen={isCustomizeOpen}
      onCustomizeOpenChange={setCustomizeOpen}
    />
  );
}
