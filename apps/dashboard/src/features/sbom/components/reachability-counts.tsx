import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { SbomReachabilityPill } from '@/features/sbom/components/reachability-pill';
import type { SbomComponentReachability } from '@irene/api/services/sbom';

/**
 * How many of the component's advisories fall under each verdict; a count of
 * zero is muted.
 *
 * @param props.reachability - The component's roll-up.
 */
export function ReachabilityCounts({
  reachability,
}: Readonly<{ reachability: SbomComponentReachability | null }>) {
  const items = [
    {
      key: 'path-found',
      tone: 'reachable',
      label: akMT('sbomModule.reachability.pathFound'),
      count: reachability?.path_found_count ?? 0,
    },
    {
      key: 'potential',
      tone: 'potential',
      label: akMT('sbomModule.reachability.potential'),
      count: reachability?.potential_count ?? 0,
    },
    {
      key: 'unknown',
      tone: 'inconclusive',
      label: akMT('sbomModule.reachability.inconclusive'),
      count: reachability?.unknown_count ?? 0,
    },
    {
      key: 'no-path-found',
      tone: 'no-path',
      label: akMT('sbomModule.reachability.noPathFound'),
      count: reachability?.no_path_found_count ?? 0,
    },
  ] as const;

  return (
    <div className="flex flex-wrap items-center gap-5.25">
      {items.map(({ key, tone, label, count }) => (
        <div
          key={key}
          className="flex items-center gap-1.75 data-[muted=true]:opacity-50"
          data-muted={count === 0}
          data-test-sbom-component-reachability-count={key}
        >
          <SbomReachabilityPill label={label} tone={tone} />

          <AkTypography variant="subtitle1">{count}</AkTypography>
        </div>
      ))}
    </div>
  );
}
