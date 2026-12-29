import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ApiCryptoAssetDetail, ApiCryptoCertificate } from '@irene/api/services/sbom';

import {
  bitsLabel,
  curveLabel,
  dayLabel,
  detectedByLabel,
  modeLabel,
  numberLabel,
  outputLabel,
  paddingLabel,
  primitiveLabel,
} from '@/features/sbom/pages/crypto-asset/facts';

import { assetTypeLabel, sourcesLabel } from '@/features/sbom/pages/cbom/labels';

import { DetailList, DetailRow, DetailSection } from './detail-section';

/**
 * What an asset is made of. A fact that does not apply to it is left out.
 *
 * @param props.asset - The asset it is about.
 */
export function AssetFacts({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  return (
    <DetailSection title={akMT('sbomModule.cbom.details.assetDetails')}>
      <DetailList>
        <DetailRow label={akMT('sbomModule.cbom.details.assetType')}>
          {assetTypeLabel(asset.asset_type)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.column.source')}>{sourcesLabel(asset)}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.primitive')}>
          {primitiveLabel(asset.primitive)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.hash')}>{asset.hash}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.keySize')}>
          {bitsLabel(asset.key_size)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.mode')}>{modeLabel(asset.mode)}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.padding')}>
          {paddingLabel(asset.padding)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.curve')}>
          {curveLabel(asset.curve)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.iterations')}>
          {numberLabel(asset.iterations)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.advisedIterations')}>
          {numberLabel(asset.advised_iterations)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.outputLength')}>
          {outputLabel(asset.output_sizes)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.keptIn')}>{asset.kept_in}</DetailRow>

        {asset.certificate && <CertificateFacts certificate={asset.certificate} />}

        <DetailRow label={akMT('sbomModule.cbom.details.detectedBy')}>
          {detectedByLabel(asset.detected_by)}
        </DetailRow>
      </DetailList>
    </DetailSection>
  );
}

/**
 * Who a certificate names, who signed it, when it holds and what it is made with.
 *
 * @param props.certificate - The certificate.
 */
function CertificateFacts({ certificate }: Readonly<{ certificate: ApiCryptoCertificate }>) {
  return (
    <Fragment>
      <DetailRow label={akMT('sbomModule.cbom.details.subject')}>{certificate.subject}</DetailRow>

      <DetailRow label={akMT('sbomModule.cbom.details.issuer')}>{certificate.issuer}</DetailRow>

      <DetailRow label={akMT('sbomModule.cbom.details.validFrom')}>
        {dayLabel(certificate.not_valid_before)}
      </DetailRow>

      <DetailRow label={akMT('sbomModule.cbom.details.validUntil')}>
        {dayLabel(certificate.not_valid_after)}
      </DetailRow>

      <DetailRow label={akMT('sbomModule.cbom.details.keyType')}>{certificate.key_type}</DetailRow>

      <DetailRow label={akMT('sbomModule.cbom.details.signatureHash')}>
        {certificate.signature_hash}
      </DetailRow>
    </Fragment>
  );
}
