import type { ComponentProps } from 'react';

import {
  assetTypeLabel,
  quantumResistanceLabel,
  strengthLabel,
} from '@/features/sbom/pages/cbom/labels';

import { AkChip } from '@irene/ui/ak-chip';
import { cn } from '@irene/ui/cn';

import type {
  ApiCryptoAsset,
  ApiCryptoQuantumStatus,
  ApiCryptoStrength,
} from '@irene/api/services/sbom';

type ChipLook = Pick<
  ComponentProps<typeof AkChip>,
  'variant' | 'color' | 'labelColor' | 'className'
>;

/** The colour each strength carries. */
const STRENGTH_COLORS = {
  weak: 'error',
  review: 'warn',
  secure: 'success',
} as const satisfies Record<ApiCryptoStrength, string>;

/* A verdict that says nothing for or against the asset, so it carries no colour. */
const NO_QUANTUM_VERDICT: ChipLook = {
  variant: 'outlined',
  labelColor: 'textSecondary',
  className: cn('border-border'),
};

/** How each quantum verdict looks. */
const QUANTUM_LOOKS = {
  safe: { variant: 'semi-filled', color: 'success' },
  vulnerable: {
    variant: 'semi-filled',
    className: cn('bg-quantum-vulnerable-surface text-quantum-vulnerable'),
  },
  not_applicable: NO_QUANTUM_VERDICT,
  unknown: NO_QUANTUM_VERDICT,
} as const satisfies Record<ApiCryptoQuantumStatus, ChipLook>;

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

/**
 * How an asset holds up against a large quantum computer.
 *
 * @param props.asset - The asset it is about.
 */
export function AssetQuantumChip({
  asset,
}: Readonly<{ asset: Pick<ApiCryptoAsset, 'asset_type' | 'quantum_status' | 'quantum_level'> }>) {
  const { className, ...look }: ChipLook = QUANTUM_LOOKS[asset.quantum_status];

  return (
    <AkChip
      {...look}
      size="small"
      label={quantumResistanceLabel(asset)}
      className={cn('uppercase', className)}
      data-test-crypto-asset-quantum={asset.quantum_status}
    />
  );
}
