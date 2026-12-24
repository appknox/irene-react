import { akMT } from '@irene/translations/intl';
import { AkTabs, AkTabsBadge, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { viewTabChange, type ScanDetailsChange } from '@/features/sbom/utils/scan-details-changes';
import type { ScanDetailsView } from '@/features/sbom/utils/list-params';

/** Props for the `SbomViewSwitch` component. */
interface SbomViewSwitchProps {
  /** Whether insights is what an address without `tab` shows. */
  opensOnInsights: boolean;
  view: ScanDetailsView;
  /** Every component of the scan, which the Complete tab's badge counts. */
  totalCount: number;
  onChange: (change: ScanDetailsChange) => void;
}

/**
 * Chooses between the reachability insights and the complete analysis.
 *
 * @param props.opensOnInsights - Whether insights needs no `tab` in the address.
 * @param props.view - The view shown.
 * @param props.totalCount - The badge of the Complete tab.
 * @param props.onChange - Called with what choosing the other view sets.
 */
export function SbomViewSwitch({
  opensOnInsights,
  view,
  totalCount,
  onChange,
}: Readonly<SbomViewSwitchProps>) {
  return (
    <AkTabs
      value={view}
      onValueChange={(next) =>
        onChange(viewTabChange(next === 'insights' ? 'insights' : 'complete', { opensOnInsights }))
      }
      className="mt-3.5 rounded-t-xs border border-b-0 border-border bg-background pt-2.5"
      data-test-sbom-scan-view-switch
    >
      <AkTabsList variant="shadow" className="px-3.5">
        <AkTabsTrigger value="insights" data-test-sbom-scan-view="insights">
          {akMT('sbomModule.reachabilityInsights.tab')}
        </AkTabsTrigger>

        <AkTabsTrigger value="complete" data-test-sbom-scan-view="complete">
          {akMT('sbomModule.reachabilityInsights.completeTab')}
          <AkTabsBadge data-test-sbom-scan-view-badge>{totalCount}</AkTabsBadge>
        </AkTabsTrigger>
      </AkTabsList>
    </AkTabs>
  );
}
