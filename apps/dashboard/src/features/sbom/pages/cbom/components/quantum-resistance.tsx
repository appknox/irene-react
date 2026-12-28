import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { quantumStatusLabel } from '@/features/sbom/pages/cbom/labels';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';

interface QuantumResistanceProps {
  asset: Pick<ApiCryptoAsset, 'asset_type' | 'quantum_status' | 'quantum_level'>;
}

/**
 * How an asset holds up against a large quantum computer.
 *
 * The NIST level is stated beside the verdict where the server gave one. Level 0 is a level,
 * and the one that matters most, so it is told apart from there being none.
 *
 * @param props.asset - The asset it is about.
 */
export function QuantumResistance({ asset }: Readonly<QuantumResistanceProps>) {
  const verdict = quantumStatusLabel(asset);

  if (asset.quantum_level !== null) {
    return (
      <span className="whitespace-nowrap" data-test-cbom-asset-quantum={asset.quantum_status}>
        <AkTypography tag="span">
          {akMT('sbomModule.cbom.quantum.level', { level: asset.quantum_level })}
        </AkTypography>

        <AkTypography tag="span" variant="body2" color="textSecondary">
          {` · ${verdict}`}
        </AkTypography>
      </span>
    );
  }

  const isVerdict = asset.quantum_status === 'safe' || asset.quantum_status === 'vulnerable';

  return (
    <AkTypography
      tag="span"
      color={isVerdict ? 'textPrimary' : 'textSecondary'}
      data-test-cbom-asset-quantum={asset.quantum_status}
    >
      {verdict}
    </AkTypography>
  );
}
