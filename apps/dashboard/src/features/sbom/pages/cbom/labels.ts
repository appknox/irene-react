import type {
  ApiCryptoAsset,
  ApiCryptoAssetType,
  ApiCryptoQuantumStatus,
  ApiCryptoSource,
  ApiCryptoStrength,
} from '@irene/api/services/sbom';

import { akMT } from '@irene/translations/intl';

/** The order types are counted and offered in, which is the design's. */
export const ASSET_TYPES: readonly ApiCryptoAssetType[] = [
  'algorithm',
  'certificate',
  'protocol',
  'key_material',
];

export const SOURCES: readonly ApiCryptoSource[] = [
  'app_code',
  'third_party_sdk',
  'open_source',
  'unknown',
];

/** The order strengths are offered in: weakest first, as the list is. */
export const STRENGTHS: readonly ApiCryptoStrength[] = ['weak', 'review', 'secure'];

const ASSET_TYPE_LABELS = {
  algorithm: 'sbomModule.cbom.assetType.algorithm',
  certificate: 'sbomModule.cbom.assetType.certificate',
  protocol: 'sbomModule.cbom.assetType.protocol',
  key_material: 'sbomModule.cbom.assetType.keyMaterial',
} as const satisfies Record<ApiCryptoAssetType, string>;

const SOURCE_LABELS = {
  app_code: 'sbomModule.cbom.source.appCode',
  third_party_sdk: 'sbomModule.cbom.source.thirdPartySdk',
  open_source: 'sbomModule.cbom.source.openSource',
  unknown: 'sbomModule.cbom.source.unknown',
} as const satisfies Record<ApiCryptoSource, string>;

const STRENGTH_LABELS = {
  weak: 'sbomModule.cbom.strength.weak',
  review: 'sbomModule.cbom.strength.review',
  secure: 'sbomModule.cbom.strength.secure',
} as const satisfies Record<ApiCryptoStrength, string>;

const QUANTUM_STATUS_LABELS = {
  safe: 'sbomModule.cbom.quantum.safe',
  vulnerable: 'sbomModule.cbom.quantum.vulnerable',
  not_applicable: 'sbomModule.cbom.quantum.notApplicable',
  unknown: 'sbomModule.cbom.quantum.unknown',
} as const satisfies Record<ApiCryptoQuantumStatus, string>;

/** What a type is called, in the active language. */
export const assetTypeLabel = (type: ApiCryptoAssetType) => akMT(ASSET_TYPE_LABELS[type]);

/** What a strength is called, in the active language. */
export const strengthLabel = (strength: ApiCryptoStrength) => akMT(STRENGTH_LABELS[strength]);

/**
 * What an asset's quantum status is called, in the active language.
 *
 * A protocol's verdict is unknown because the server it connects to settles it. Any other
 * asset's is unknown because the scan did not recognise it, so it is not worded the same.
 *
 * @param asset - The asset it is about.
 * @returns The wording for it.
 */
export function quantumStatusLabel({
  asset_type,
  quantum_status,
}: Pick<ApiCryptoAsset, 'asset_type' | 'quantum_status'>): string {
  if (quantum_status === 'unknown' && asset_type === 'protocol') {
    return akMT('sbomModule.cbom.quantum.dependsOnServer');
  }

  return akMT(QUANTUM_STATUS_LABELS[quantum_status]);
}

/**
 * What a source is called, in the active language.
 *
 * @param source - The source as the server named it. A place names its own as free text, so
 * one this app has no wording for is returned as it was sent.
 * @returns The wording for it.
 */
export function sourceLabel(source: string): string {
  const known = SOURCES.find((candidate) => candidate === source);

  return known === undefined ? source : akMT(SOURCE_LABELS[known]);
}

/** Every source an asset was found in, on one line and in the order the server gave them. */
export const sourcesLabel = (asset: Pick<ApiCryptoAsset, 'sources'>) =>
  asset.sources.map(sourceLabel).join(', ');
