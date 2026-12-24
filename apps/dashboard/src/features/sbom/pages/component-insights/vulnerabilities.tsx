import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import { sbomAllVulnerabilitiesQuery } from '@/features/sbom/queries/sbom';
import { selectedVulnerabilityIndex } from '@/features/sbom/utils/advisory';
import { cleanVersion, isComponentOutdated } from '@/relations/sbom';

import { CurrentVulnerability } from './current-vulnerability';
import { SbomFindingPager } from './finding-pager';

/** What the section is called, in its own row or beside the pager. */
const SectionHeading = () => <AkTypography variant="h6">{akMT('vulnerabilities')}</AkTypography>;

/** The heading over a box, for every state but the list, whose pager row holds the heading. */
const HeadedSection = ({ children }: Readonly<{ children: ReactNode }>) => (
  <div className="flex w-full flex-col gap-3.5">
    <SectionHeading />

    {children}
  </div>
);

/** Stands in for the list while it is read. */
const LoadingBox = () => (
  <div
    className="flex flex-col gap-2.75 rounded-xs border border-border bg-background p-3.5"
    data-test-sbom-insights-vulnerabilities-loading
  >
    <AkSkeleton width="200px" height="18px" />

    <AkSkeleton width="100%" height="14px" />

    <AkSkeleton width="100%" height="120px" />
  </div>
);

/** Says the list could not be read, and reads it again on request. */
const ErrorBox = ({ onRetry }: Readonly<{ onRetry: () => void }>) => (
  <div
    role="alert"
    className="
      flex flex-col items-start gap-2.75 rounded-xs border border-border bg-background p-3.5
    "
    data-test-sbom-insights-vulnerabilities-error
  >
    <AkTypography>{akMT('sbomModule.componentInsights.loadError')}</AkTypography>

    <AkButton variant="outlined" onClick={onRetry}>
      {akMT('cyod.viewer.retry')}
    </AkButton>
  </div>
);

/** Says there are none, and that the component is outdated when it is. */
const EmptyBox = ({ component }: Readonly<{ component: SbomComponent }>) => (
  <div
    className="flex flex-col gap-1.75 rounded-xs border border-border bg-background p-3.5"
    data-test-sbom-insights-vulnerabilities-empty
  >
    <AkTypography>{akMT('sbomModule.componentInsights.noKnownVulnerabilities')}</AkTypography>

    {isComponentOutdated(component) && (
      <AkTypography color="textSecondary" data-test-sbom-insights-vulnerabilities-outdated>
        {akMT('sbomModule.componentInsights.outdated', {
          current: cleanVersion(component.version),
          latest: cleanVersion(component.latestVersion),
        })}
      </AkTypography>
    )}
  </div>
);

/** Props for the `ComponentVulnerabilities` component. */
interface ComponentVulnerabilitiesProps {
  component: SbomComponent;
  /** The one to open, by its id or the CVE its source names; the first when absent or unknown. */
  selectedId?: string;
  onSelect: (vulnerabilityId: string) => void;
}

/**
 * A component's vulnerabilities, one at a time, with a pager over them.
 *
 * @param props.component - The component.
 * @param props.selectedId - The vulnerability to open.
 * @param props.onSelect - Called with the id of the one the pager moves to.
 */
export function ComponentVulnerabilities({
  component,
  selectedId,
  onSelect,
}: Readonly<ComponentVulnerabilitiesProps>) {
  const { data, isPending, isFetching, isError, refetch } = useQuery(
    sbomAllVulnerabilitiesQuery(component.id)
  );

  if (isPending || isFetching) {
    return (
      <HeadedSection>
        <LoadingBox />
      </HeadedSection>
    );
  }

  if (isError) {
    return (
      <HeadedSection>
        <ErrorBox onRetry={() => void refetch()} />
      </HeadedSection>
    );
  }

  const index = selectedVulnerabilityIndex(data, selectedId);
  const current = data[index];

  if (!current) {
    return (
      <HeadedSection>
        <EmptyBox component={component} />
      </HeadedSection>
    );
  }

  const openAt = (position: number) => {
    const id = data[position - 1]?.vulnerability.vulnerabilityId;

    if (id) {
      onSelect(id);
    }
  };

  return (
    <div className="w-full overflow-hidden rounded-xs border border-border bg-background">
      <div
        className="
          flex w-full items-center justify-between border-b border-border bg-neutral-100 px-3.5
          py-1.75
        "
      >
        <SectionHeading />

        <SbomFindingPager position={index + 1} total={data.length} onPositionChange={openAt} />
      </div>

      <CurrentVulnerability audit={current} component={component} audits={data} />
    </div>
  );
}
