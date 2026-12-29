import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail, ApiCryptoReference } from '@irene/api/services/sbom';

import { quantumResistanceLabel, quantumStatusLabel } from '@/features/sbom/pages/cbom/labels';
import { quantumMeaningOf } from '@/features/sbom/pages/cbom/meanings';

import { DetailSection } from './detail-section';
import { NistLevels } from './nist-levels';
import { ReferenceLink } from './references';

/* The document behind the levels, for a result whose own texts are missing. */
const NIST_CATEGORIES: ApiCryptoReference = {
  title: 'NIST: post-quantum security strength categories',
  url: 'https://csrc.nist.gov/projects/post-quantum-cryptography/post-quantum-cryptography-standardization/evaluation-criteria/security-(evaluation-criteria)',
};

/**
 * How an asset holds up against a large quantum computer: the rating, what it comes from, what
 * to plan because of it, and what the levels stand for.
 *
 * @param props.asset - The asset it is about.
 */
export function QuantumSecurity({ asset }: Readonly<{ asset: ApiCryptoAssetDetail }>) {
  const texts = asset.guide?.quantum;
  const references = texts?.references ?? [NIST_CATEGORIES];

  return (
    <DetailSection
      title={akMT('sbomModule.cbom.column.quantum')}
      rating={
        <AkChip
          variant="outlined"
          size="small"
          label={quantumResistanceLabel(asset)}
          labelColor="textSecondary"
          className="border-border uppercase"
          data-test-crypto-asset-quantum={asset.quantum_status}
        />
      }
    >
      <div className="flex flex-col gap-3 p-3.5">
        <AkTypography breakWord>
          <strong>
            {akMT('sbomModule.cbom.quantum.verdict', { verdict: quantumStatusLabel(asset) })}
          </strong>{' '}
          {texts?.explanation ?? quantumMeaningOf(asset)}
        </AkTypography>

        {texts && texts.advice !== '' && <AkTypography breakWord>{texts.advice}</AkTypography>}

        <NistLevels level={asset.quantum_level} />

        <ul className="flex flex-col gap-1.5">
          {references.map((reference) => (
            <li key={reference.url}>
              <ReferenceLink reference={reference} />
            </li>
          ))}
        </ul>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('sbomModule.cbom.quantum.nist.informational')}
        </AkTypography>
      </div>
    </DetailSection>
  );
}
