import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail, ApiCryptoGuide } from '@irene/api/services/sbom';

import { AssetStrengthChip } from '@/features/sbom/pages/cbom/components/asset-chips';

import { DetailHeading, DetailSection } from './detail-section';
import { FirstFew } from './first-few';
import { ReferenceLink } from './references';
import { VendorRequest } from './vendor-request';

/* A hash can be in the SDKs of many vendors, and each gets a request of its own. */
const REQUESTS_SHOWN_AT_FIRST = 2;

/**
 * How an asset holds up today: why, by which rule, what to do about it and where to read more.
 *
 * A result from before the ratings had rules has no guide, nor has a rule newer than the texts. The words of the scanner stand in
 * for it then.
 *
 * @param props.asset - The asset it is about.
 */
export function CurrentStrength({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  const { guide } = asset;

  return (
    <DetailSection
      title={akMT('sbomModule.cbom.column.strength')}
      rating={<AssetStrengthChip asset={asset} />}
    >
      <div className="flex flex-col gap-3.5 p-3.5">
        <div className="flex flex-col gap-1">
          <AkTypography breakWord>{guide?.reason ?? asset.reason}</AkTypography>

          {asset.rule !== '' && (
            <AkTypography variant="body2" color="textSecondary">
              {akMT('sbomModule.cbom.details.rule')}{' '}
              <span className="font-mono">{`${asset.rule} · ${guide?.title ?? asset.rule_title}`}</span>
            </AkTypography>
          )}
        </div>

        {guide ? (
          <Guidance asset={asset} guide={guide} />
        ) : (
          asset.recommendation !== '' && (
            <div className="flex flex-col gap-1.5">
              <DetailHeading>{akMT('sbomModule.cbom.details.actions')}</DetailHeading>

              <AkTypography breakWord>{asset.recommendation}</AkTypography>
            </div>
          )
        )}
      </div>
    </DetailSection>
  );
}

interface GuidanceProps {
  asset: Pick<ApiCryptoAssetDetail, 'sources'>;
  guide: ApiCryptoGuide;
}

/**
 * What to do about an asset, in the order to do it.
 *
 * @param props.asset - The asset it is about.
 * @param props.guide - The texts on it.
 */
function Guidance({ asset, guide }: Readonly<GuidanceProps>) {
  return (
    <Fragment>
      <div className="flex flex-col gap-1.5">
        <DetailHeading>{akMT('sbomModule.cbom.details.actions')}</DetailHeading>

        <AkTypography>{guide.intro}</AkTypography>

        {guide.steps.length > 0 && (
          <ol className="flex list-decimal flex-col gap-1.5 pl-4.25">
            {guide.steps.map((step) => (
              <li key={step}>
                <AkTypography tag="span" breakWord>
                  {step}
                </AkTypography>
              </li>
            ))}
          </ol>
        )}
      </div>

      <VendorRequests asset={asset} requests={guide.requests} />

      {guide.confirm !== '' && (
        <div className="flex flex-col gap-1">
          <AkTypography variant="body2" color="textSecondary">
            {akMT('sbomModule.cbom.details.confirm')}
          </AkTypography>

          <AkTypography>{guide.confirm}</AkTypography>
        </div>
      )}

      {guide.references.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <DetailHeading>{akMT('sbomModule.cbom.details.references')}</DetailHeading>

          <ul className="flex list-disc flex-col gap-1.5 pl-4.25">
            {guide.references.map((reference) => (
              <li key={reference.url}>
                <ReferenceLink reference={reference} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Fragment>
  );
}

interface VendorRequestsProps {
  asset: Pick<ApiCryptoAssetDetail, 'sources'>;
  requests: ApiCryptoGuide['requests'];
}

/**
 * The text to send for each library an asset is in, named only where there is more than one.
 *
 * @param props.asset - The asset it is about, whose source says who is asked.
 * @param props.requests - The texts, one for each library.
 */
function VendorRequests({ asset, requests }: Readonly<VendorRequestsProps>) {
  const title = asset.sources.includes('open_source')
    ? akMT('sbomModule.cbom.details.requestProject')
    : akMT('sbomModule.cbom.details.requestVendor');

  return (
    <FirstFew items={requests} limit={REQUESTS_SHOWN_AT_FIRST} label={title}>
      {(shown) =>
        shown.map(({ owner, text }) => (
          <VendorRequest
            key={owner}
            text={text}
            title={
              requests.length > 1 && owner !== ''
                ? akMT('sbomModule.cbom.details.requestFor', { request: title, owner })
                : title
            }
          />
        ))
      }
    </FirstFew>
  );
}
