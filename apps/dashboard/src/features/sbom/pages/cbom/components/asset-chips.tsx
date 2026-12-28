import { AkChip } from '@irene/ui/ak-chip';
import { assetTypeLabel, strengthLabel } from '@/features/sbom/pages/cbom/labels';
import type { ApiCryptoAsset, ApiCryptoStrength } from '@irene/api/services/sbom';

/** The colour each strength carries. */
const STRENGTH_COLORS = {
  weak: 'error',
  review: 'warn',
  secure: 'success',
} as const satisfies Record<ApiCryptoStrength, string>;

/**
 * What kind of cryptography an asset is.
 *
 * @param props.asset - The asset it is about.
 */
export function AssetTypeChip({ asset }: Readonly<{ asset: Pick<ApiCryptoAsset, 'asset_type'> }>) {
  return (
    <AkChip
      variant="outlined"
      size="small"
      label={assetTypeLabel(asset.asset_type)}
      labelColor="textSecondary"
      className="border-border tracking-wide uppercase"
      data-test-cbom-asset-type
    />
  );
}

/**
 * How an asset holds up against today's attacks.
 *
 * @param props.asset - The asset it is about.
 */
export function AssetStrengthChip({
  asset,
}: Readonly<{ asset: Pick<ApiCryptoAsset, 'strength'> }>) {
  return (
    <AkChip
      variant="semi-filled"
      size="small"
      color={STRENGTH_COLORS[asset.strength]}
      label={strengthLabel(asset.strength)}
      className="uppercase"
      data-test-cbom-asset-strength={asset.strength}
    />
  );
}
