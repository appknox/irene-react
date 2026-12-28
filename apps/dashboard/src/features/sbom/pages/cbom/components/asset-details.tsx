import { formatDateTime, getUTCDateString } from '@irene/translations/date-time';
import { akMT, getIntl } from '@irene/translations/intl';
import type { ApiCryptoAssetDetail, ApiCryptoCertificate } from '@irene/api/services/sbom';

import { sourcesLabel } from '@/features/sbom/pages/cbom/labels';

import { AssetStrengthChip } from './asset-chips';
import { AssetPlaces } from './asset-places';
import { DetailList, DetailRow, DetailSection } from './detail-section';
import { QuantumResistance } from './quantum-resistance';

/*
  A certificate states its dates in UTC, so the day is read there: a reader's own zone can shift
  it to the day before or after. What the app wrote is not always a date, and is then worth more
  as it was written than blank.
*/
const dateLabel = (date: string) => formatDateTime(getUTCDateString(date), 'mediumDate') || date;

/**
 * Everything known about one asset: how it is rated and why, what it is, and where it is used.
 *
 * @param props.asset - The asset, with its details.
 */
export function AssetDetails({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  return (
    <div className="flex flex-col gap-3.5">
      <AssetAssessment asset={asset} />

      <AssetProperties asset={asset} />

      {asset.certificate && <CertificateDetails certificate={asset.certificate} />}

      <AssetPlaces asset={asset} />
    </div>
  );
}

/**
 * How an asset is rated, why, and what to do about it.
 *
 * @param props.asset - The asset it is about.
 */
function AssetAssessment({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  return (
    <DetailSection title={akMT('sbomModule.cbom.details.assessment')}>
      <DetailList>
        <DetailRow label={akMT('sbomModule.cbom.column.strength')}>
          <AssetStrengthChip asset={asset} />
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.column.quantum')}>
          <QuantumResistance asset={asset} />
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.reason')}>{asset.reason}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.recommendation')}>
          {asset.recommendation}
        </DetailRow>
      </DetailList>
    </DetailSection>
  );
}

/**
 * What an asset is made of. A property that does not apply to it is left out.
 *
 * @param props.asset - The asset it is about.
 */
function AssetProperties({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  return (
    <DetailSection title={akMT('sbomModule.cbom.details.properties')}>
      <DetailList>
        <DetailRow label={akMT('sbomModule.cbom.column.source')}>{sourcesLabel(asset)}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.primitive')}>{asset.primitive}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.keySize')}>
          {asset.key_size === null
            ? null
            : akMT('sbomModule.cbom.details.keySizeInBits', { bits: asset.key_size })}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.mode')}>{asset.mode}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.padding')}>{asset.padding}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.iterations')}>
          {asset.iterations === null ? null : getIntl().formatNumber(asset.iterations)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.detectedBy')}>
          {asset.detected_by.join(', ')}
        </DetailRow>
      </DetailList>
    </DetailSection>
  );
}

/**
 * Who a certificate names, who signed it, and when it holds.
 *
 * @param props.certificate - The certificate.
 */
function CertificateDetails({ certificate }: Readonly<{ certificate: ApiCryptoCertificate }>) {
  return (
    <DetailSection title={akMT('sbomModule.cbom.details.certificate')}>
      <DetailList>
        <DetailRow label={akMT('sbomModule.cbom.details.subject')}>{certificate.subject}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.issuer')}>{certificate.issuer}</DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.validFrom')}>
          {dateLabel(certificate.not_valid_before)}
        </DetailRow>

        <DetailRow label={akMT('sbomModule.cbom.details.validUntil')}>
          {dateLabel(certificate.not_valid_after)}
        </DetailRow>
      </DetailList>
    </DetailSection>
  );
}
