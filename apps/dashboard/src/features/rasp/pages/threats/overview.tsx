import { DetectionsChart } from './components/detections-chart';
import { HealthCard } from './components/health-card';
import { RiskiestDevicesCard, TopAppsCard, TopDetectionsCard } from './components/overview-lists';
import { PatternsCard } from './components/patterns-card';
import { SummaryCard } from './components/summary-card';

/**
 * The Overview tab: what happened in the range, what is rising, and where.
 * Each card reads and fails on its own.
 */
export function RaspThreatOverviewPage() {
  return (
    <>
      <SummaryCard />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DetectionsChart />

        <TopDetectionsCard />
      </div>

      <PatternsCard />

      <div className="grid gap-6 xl:grid-cols-2">
        <TopAppsCard />

        <RiskiestDevicesCard />
      </div>

      <HealthCard />
    </>
  );
}
