import { akMT } from '@irene/translations/intl';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTypography } from '@irene/ui/ak-typography';

import { ReachabilityCounts } from '@/features/sbom/components/reachability-counts';
import { useSbomComponentRecords } from '@/features/sbom/hooks/use-component-records';
import { useDropOnLeave } from '@/features/sbom/hooks/use-drop-on-leave';
import { SbomComponentPageSkeleton } from '@/features/sbom/pages/component-details/page-skeleton';
import { sbomKeys } from '@/features/sbom/queries/keys';
import { hasReachabilitySummary } from '@/relations/sbom';

import { ComponentFacts } from './component-facts';
import { ComponentHeader } from './component-header';
import { ComponentVulnerabilities } from './vulnerabilities';

/** Props for the `SbomComponentInsightsPage` component. */
interface SbomComponentInsightsPageProps {
  /** The SBOM project, scan, component and parent in the address; parent `'0'` for none. */
  projectId: string;
  fileId: string;
  componentId: string;
  parentId: string;
  /** The vulnerability in the address. */
  vulnerabilityId?: string;
  onVulnerabilityChange: (vulnerabilityId: string) => void;
}

/**
 * What the vulnerabilities of one component mean for the app: what the component
 * is, how many of its advisories the app reaches, and each of them in turn.
 * Both the component and its vulnerabilities are read when the page is opened
 * and dropped when it is left.
 *
 * @param props.componentId - The component.
 * @param props.vulnerabilityId - The vulnerability to open, by its id or its CVE; the first when absent or unknown.
 * @param props.onVulnerabilityChange - Called with the id the pager moves to; the host puts it in the address.
 */
export function SbomComponentInsightsPage({
  componentId,
  vulnerabilityId,
  onVulnerabilityChange,
}: Readonly<SbomComponentInsightsPageProps>) {
  const { component, file, project } = useSbomComponentRecords(componentId);

  useDropOnLeave(sbomKeys.component(componentId), sbomKeys.allVulnerabilities(componentId));

  if (!component || !file || !project) {
    return <SbomComponentPageSkeleton />;
  }

  return (
    <div className="flex w-full flex-col" data-test-sbom-insights-page>
      <div className="pt-3.5 pb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      <div className="flex w-full flex-col gap-5.25">
        <ComponentHeader component={component} />

        <ComponentFacts component={component} />

        {hasReachabilitySummary(component) && (
          <div
            className="
              flex w-full flex-wrap items-center gap-5.25 rounded-xs border border-border
              bg-background p-3.5
            "
            data-test-sbom-insights-reachability
          >
            <AkTypography variant="subtitle1">
              {akMT('sbomModule.componentInsights.reachabilityOverview')}
            </AkTypography>

            <ReachabilityCounts reachability={component.reachability} />
          </div>
        )}

        <ComponentVulnerabilities
          component={component}
          selectedId={vulnerabilityId}
          onSelect={onVulnerabilityChange}
        />
      </div>
    </div>
  );
}
