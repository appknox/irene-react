import { useId, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomComponentSummary } from '@/features/sbom/components/component-summary';
import { cleanVersion } from '@/relations/sbom';

/** The facts worth a chip, leaving out what the component has nothing for. */
function factsOf({ isDependency, version, latestVersion, licenses }: SbomComponent) {
  const current = cleanVersion(version);

  /* As the server sent it: the summary is what reads a lower "latest" as a dash. */
  const latest = cleanVersion(latestVersion);

  const facts = [
    {
      key: 'dependency',
      icon: 'mdi:link-variant',
      label: isDependency ? akMT('dependencyTypes.transitive') : akMT('dependencyTypes.direct'),
    },
    { key: 'version', icon: 'mdi:tag-outline', label: current && `v${current}` },
    {
      key: 'latest',
      icon: 'mdi:arrow-up-circle-outline',
      label: latest && `${akMT('sbomModule.componentInsights.latest')} ${latest}`,
    },
    /* The server may send none. */
    { key: 'license', icon: 'mdi:license', label: licenses?.length ? licenses.join(', ') : '' },
  ] as const;

  return facts.filter(({ label }) => label !== '');
}

/**
 * The component's own details in a box: a few as chips while it is closed, the
 * whole summary while it is open. It starts closed.
 *
 * @param props.component - The component.
 */
export function ComponentFacts({ component }: Readonly<{ component: SbomComponent }>) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();

  return (
    <div className="w-full overflow-hidden rounded-xs border border-border bg-background">
      <div className="flex items-center justify-between gap-3.5 bg-neutral-100 px-3.5 py-1.75">
        <div className="flex flex-wrap items-center gap-2.75">
          <AkTypography variant="h6">{akMT('sbomModule.componentDetails')}</AkTypography>

          {!isOpen && (
            <div className="flex flex-wrap items-center gap-1.75">
              {factsOf(component).map(({ key, icon, label }) => (
                <AkChip
                  key={key}
                  variant="outlined"
                  size="small"
                  icon={<AkIcon name={icon} />}
                  label={label}
                  data-test-sbom-insights-facts-chip={key}
                />
              ))}
            </div>
          )}
        </div>

        <AkIconButton
          size="small"
          aria-expanded={isOpen}
          aria-controls={isOpen ? contentId : undefined}
          aria-label={
            isOpen
              ? akMT('sbomModule.componentInsights.hideComponentDetails')
              : akMT('sbomModule.componentInsights.showComponentDetails')
          }
          onClick={() => setIsOpen((open) => !open)}
          data-test-sbom-insights-facts-toggle
        >
          <AkIcon
            name={isOpen ? 'material-symbols:arrow-drop-up' : 'material-symbols:arrow-drop-down'}
          />
        </AkIconButton>
      </div>

      {isOpen && (
        <div id={contentId} className="p-1.75" data-test-sbom-insights-facts-content>
          <SbomComponentSummary component={component} hideReachability />
        </div>
      )}
    </div>
  );
}
