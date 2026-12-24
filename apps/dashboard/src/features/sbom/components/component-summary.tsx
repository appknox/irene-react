import { Fragment, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkLink } from '@irene/ui/ak-link';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import {
  aiFamily,
  cleanVersion,
  evidenceLocations,
  hasFoundLocations,
  hasIdentifiedModelName,
  hasReachabilitySummary,
  isMLModel,
  isPlatformManagedAi,
  latestVersionDisplay,
  primaryLink,
} from '@/relations/sbom';

import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { aiPurposeText } from '@/features/sbom/utils/ai-labels';
import { isWebUrl } from '@/features/sbom/utils/web-url';

import { ReachabilityCounts } from './reachability-counts';

/** One line of the summary. */
interface SummaryRow {
  key: string;
  label: string;
  value: ReactNode;
  info?: ReactNode;
}

/** The words for what the component is. */
function typeText(component: SbomComponent) {
  if (isMLModel(component.type)) {
    return akMT('sbomModule.mlModel');
  }

  if (isPlatformManagedAi(component)) {
    return akMT('sbomModule.aiTypeLabel.platformManagedAi');
  }

  return component.type.charAt(0).toUpperCase() + component.type.slice(1) || '-';
}

/** A value shown as words. */
const Words = ({ children }: Readonly<{ children: ReactNode }>) => (
  <AkTypography variant="h6" data-test-sbom-component-summary-value>
    {children}
  </AkTypography>
);

/** The model's page, as a link only when it is a web address. */
function ReferenceLink({ href }: Readonly<{ href: string }>) {
  if (!isWebUrl(href)) {
    return <Words>{href}</Words>;
  }

  return (
    <AkLink
      href={href}
      target="_blank"
      underline="always"
      data-test-sbom-component-summary-value
      data-test-sbom-component-reference-link
    >
      <AkTypography variant="h6" tag="span" color="inherit">
        {href}
      </AkTypography>
    </AkLink>
  );
}

/** Every location the component was found at, one a line, behind an info icon. */
function LocationsInfo({ locations }: Readonly<{ locations: string[] }>) {
  return (
    <AkTooltip
      title={
        <div className="w-[300px] whitespace-pre-line" data-test-sbom-component-locations-list>
          {locations.join('\n')}
        </div>
      }
      arrow
      side="right"
    >
      <button
        type="button"
        aria-label={akMT('sbomModule.foundInLocations')}
        className="inline-flex text-secondary"
        data-test-sbom-component-locations-info
      >
        <AkIcon name="material-symbols:info" />
      </button>
    </AkTooltip>
  );
}

/** The first location, with how many more there are. */
function locationsRow(component: SbomComponent): SummaryRow {
  const locations = evidenceLocations(component);
  const [first] = locations;
  const others = locations.length - 1;

  return {
    key: 'locations',
    label: akMT('sbomModule.foundInLocations'),
    value: (
      <Words>
        {others > 0 ? `${first} ${akMT('sbomModule.foundInMore', { count: others })}` : first}
      </Words>
    ),
    info: others > 0 ? <LocationsInfo locations={locations} /> : undefined,
  };
}

/** What the component is, its versions and where it stands. */
function generalRows(component: SbomComponent): SummaryRow[] {
  const version = cleanVersion(component.version);
  const latest = latestVersionDisplay(component);

  return [
    {
      key: 'type',
      label: akMT('sbomModule.componentType'),
      value: <Words>{typeText(component)}</Words>,
    },
    {
      key: 'dependency-type',
      label: akMT('dependencyType'),
      value: (
        <Words>
          {component.isDependency
            ? akMT('dependencyTypes.transitive')
            : akMT('dependencyTypes.direct')}
        </Words>
      ),
    },
    ...(version
      ? [{ key: 'version', label: akMT('version'), value: <Words>{version}</Words> }]
      : []),
    ...(latest
      ? [
          {
            key: 'latest-version',
            label: akMT('sbomModule.latestVersion'),
            value: <Words>{latest}</Words>,
          },
        ]
      : []),
    {
      key: 'status',
      label: akMT('status'),
      value: <SbomComponentStatus component={component} />,
    },
  ];
}

/** Its reachability, unless that is left out, author, licences and, for an AI component, locations. */
function provenanceRows(component: SbomComponent, hideReachability: boolean): SummaryRow[] {
  const rows: SummaryRow[] = [];

  if (!hideReachability && hasReachabilitySummary(component)) {
    rows.push({
      key: 'reachability',
      label: akMT('sbomModule.reachability.title'),
      value: <ReachabilityCounts reachability={component.reachability} />,
    });
  }

  if (component.author) {
    rows.push({ key: 'author', label: akMT('author'), value: <Words>{component.author}</Words> });
  }

  if (component.licenses?.length > 0) {
    rows.push({
      key: 'license',
      label: akMT('license'),
      value: <Words>{component.licenses.join(', ')}</Words>,
    });
  }

  /* Locations are found for regular components too, so the row is gated on the AI flag. */
  if (component.isAiComponent && hasFoundLocations(component)) {
    rows.push(locationsRow(component));
  }

  return rows;
}

/** What only an ML model or an AI component has. */
function aiRows(component: SbomComponent): SummaryRow[] {
  const rows: SummaryRow[] = [];

  if (isMLModel(component.type)) {
    rows.push({
      key: 'reference-link',
      label: akMT('referenceLink'),
      value: <ReferenceLink href={primaryLink(component) ?? ''} />,
    });
  }

  if (component.isAiComponent && aiFamily(component) !== '-') {
    rows.push({
      key: 'family',
      label: akMT('sbomModule.aiFamilyColumn'),
      value: <Words>{aiFamily(component)}</Words>,
    });
  }

  if (component.isAiComponent) {
    rows.push({
      key: 'purpose',
      label: akMT('sbomModule.aiPurposeColumn'),
      value: <Words>{aiPurposeText(component)}</Words>,
    });
  }

  if (hasIdentifiedModelName(component)) {
    rows.push({
      key: 'identification',
      label: akMT('sbomModule.modelIdentificationMethod'),
      value: (
        <Words>
          {component.aiModelIdentificationConfidence === 'verified'
            ? akMT('sbomModule.modelIdentifiedVerified')
            : akMT('sbomModule.modelIdentifiedHeuristic')}
        </Words>
      ),
    });
  }

  return rows;
}

/** Props for the `SbomComponentSummary` component. */
interface SbomComponentSummaryProps {
  component: SbomComponent;
  hideReachability?: boolean;
}

/**
 * A component's facts, one a line, leaving out what it has nothing for.
 *
 * @param props.component - The component.
 * @param props.hideReachability - Leaves the reachability counts out, for a page that shows them itself.
 */
export function SbomComponentSummary({
  component,
  hideReachability = false,
}: Readonly<SbomComponentSummaryProps>) {
  const rows = [
    ...generalRows(component),
    ...provenanceRows(component, hideReachability),
    ...aiRows(component),
  ];

  return (
    <div className="w-full">
      {rows.map(({ key, label, value, info }, index) => (
        <Fragment key={key}>
          {index > 0 && <AkDivider />}

          <div className="flex items-center p-1.75" data-test-sbom-component-summary-row={key}>
            <div className="flex w-40 shrink-0 items-center gap-0.75">
              <AkTypography color="textSecondary">{label}</AkTypography>

              {info}
            </div>

            {value}
          </div>
        </Fragment>
      ))}
    </div>
  );
}
