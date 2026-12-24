import { AkTypography } from '@irene/ui/ak-typography';
import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { displayCoordinate } from '@/features/sbom/utils/package-coordinate';
import type { SbomComponent } from '@irene/api/services/sbom';

/**
 * What the component is called in its ecosystem, and what it stands at.
 *
 * @param props.component - The component.
 */
export function ComponentHeader({ component }: Readonly<{ component: SbomComponent }>) {
  return (
    <div
      className="
        flex w-full flex-wrap items-center justify-between gap-3.5 rounded-xs border border-border
        bg-background p-3.5
      "
    >
      <AkTypography
        variant="h5"
        className="font-mono wrap-anywhere"
        data-test-sbom-insights-coordinate
      >
        {displayCoordinate(component)}
      </AkTypography>

      <SbomComponentStatus component={component} />
    </div>
  );
}
