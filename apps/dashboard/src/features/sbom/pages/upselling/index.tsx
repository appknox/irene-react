import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import sbomUpsellingImage from '@irene/ui/images/sbom-upselling.png';

import { SbomRequestFooter } from './request-footer';

/** Props for the `SbomUpsellingPage` component. */
interface SbomUpsellingPageProps {
  onRequested?: () => void;
}

/** A heading and the features listed under it. */
interface FeatureGroupProps {
  title: string;
  features: string[];
}

/** What the module offers, in the two groups it is introduced by. */
const featureGroups = (): FeatureGroupProps[] => [
  {
    title: akMT('sbomModule.sbomFeaturesTitle'),
    features: [
      akMT('sbomModule.sbomFeatures.oneClickAnalysis'),
      akMT('sbomModule.sbomFeatures.identifyDependencies'),
      akMT('sbomModule.sbomFeatures.uncoverVulnerabilities'),
      akMT('sbomModule.sbomFeatures.componentInsights'),
    ],
  },
  {
    title: akMT('sbomModule.aiBomFeaturesTitle'),
    features: [
      akMT('sbomModule.aiBomFeatures.discoverAiComponents'),
      akMT('sbomModule.aiBomFeatures.uncoverAiSecrets'),
      akMT('sbomModule.aiBomFeatures.providerModelInsights'),
      akMT('sbomModule.aiBomFeatures.unifiedVisibility'),
    ],
  },
];

/**
 * One group of features, each marked as verified.
 *
 * @param props.title - The group's heading.
 * @param props.features - What each line says.
 */
function FeatureGroup({ title, features }: Readonly<FeatureGroupProps>) {
  return (
    <Fragment>
      <AkTypography variant="subtitle1" className="mt-2.5" data-test-sbom-upselling-group-title>
        {title}
      </AkTypography>

      {features.map((feature) => (
        <div key={feature} className="flex items-center gap-1.75" data-test-sbom-upselling-feature>
          <AkIcon
            name="material-symbols:verified-user"
            className="size-5.25 shrink-0 text-success"
          />

          <AkTypography>{feature}</AkTypography>
        </div>
      ))}
    </Fragment>
  );
}

/**
 * What Software Composition Analysis is, for an organization without the SBOM feature, and the
 * button that asks for it.
 *
 * @param props.onRequested - Called once after the feature was asked for.
 */
export function SbomUpsellingPage({ onRequested }: Readonly<SbomUpsellingPageProps>) {
  return (
    <div
      className="flex w-full flex-col bg-background pt-2.5 shadow-6"
      data-test-sbom-upselling-page
    >
      <div className="flex h-93.75 w-full items-center justify-center bg-upselling">
        <img
          src={sbomUpsellingImage}
          alt="sbom-feature-request"
          className="h-68.5 w-108.5 max-w-full"
          data-test-sbom-upselling-image
        />
      </div>

      <div className="flex flex-col gap-3.5 px-17.5 py-8.75">
        <AkTypography variant="h5" data-test-sbom-upselling-title>
          {akMT('sbomModule.introducingSCA')}
        </AkTypography>

        <AkTypography data-test-sbom-upselling-subtitle>
          {akMT('sbomModule.scaOverview')}
        </AkTypography>

        <AkDivider color="dark" />

        {featureGroups().map((group) => (
          <FeatureGroup key={group.title} {...group} />
        ))}
      </div>

      <SbomRequestFooter onRequested={onRequested} />
    </div>
  );
}
