import type { ApiCryptoAsset, ApiCryptoSource, ApiCryptoStrength } from '@irene/api/services/sbom';
import { akMT } from '@irene/translations/intl';

const SOURCE_MEANINGS = {
  app_code: 'sbomModule.cbom.hint.source.appCode',
  third_party_sdk: 'sbomModule.cbom.hint.source.thirdPartySdk',
  open_source: 'sbomModule.cbom.hint.source.openSource',
  unknown: 'sbomModule.cbom.hint.source.unknown',
} as const satisfies Record<ApiCryptoSource, string>;

const STRENGTH_MEANINGS = {
  weak: 'sbomModule.cbom.hint.strength.weak',
  review: 'sbomModule.cbom.hint.strength.review',
  secure: 'sbomModule.cbom.hint.strength.secure',
} as const satisfies Record<ApiCryptoStrength, string>;

const QUANTUM_MEANINGS = {
  notApplicable: 'sbomModule.cbom.hint.quantum.notApplicable',
  level0: 'sbomModule.cbom.hint.quantum.level0',
  level1: 'sbomModule.cbom.hint.quantum.level1',
  level2: 'sbomModule.cbom.hint.quantum.level2',
  level3: 'sbomModule.cbom.hint.quantum.level3',
  level4: 'sbomModule.cbom.hint.quantum.level4',
  level5: 'sbomModule.cbom.hint.quantum.level5',
  safe: 'sbomModule.cbom.hint.quantum.safe',
  dependsOnServer: 'sbomModule.cbom.hint.quantum.dependsOnServer',
  unknown: 'sbomModule.cbom.hint.quantum.unknown',
} as const;

interface QuantumValue {
  id: keyof typeof QUANTUM_MEANINGS;
  asset: Pick<ApiCryptoAsset, 'asset_type' | 'quantum_status' | 'quantum_level'>;
}

/**
 * Every answer the quantum column can give, each as an asset that has it, so that it is worded
 * here as it is in the column.
 */
export const QUANTUM_VALUES: readonly QuantumValue[] = [
  { id: 'notApplicable', asset: algorithm('not_applicable', null) },
  { id: 'level0', asset: algorithm('vulnerable', 0) },
  { id: 'level1', asset: algorithm('safe', 1) },
  { id: 'level2', asset: algorithm('safe', 2) },
  { id: 'level3', asset: algorithm('safe', 3) },
  { id: 'level4', asset: algorithm('safe', 4) },
  { id: 'level5', asset: algorithm('safe', 5) },
  { id: 'safe', asset: algorithm('safe', null) },
  {
    id: 'dependsOnServer',
    asset: { asset_type: 'protocol', quantum_status: 'unknown', quantum_level: null },
  },
  { id: 'unknown', asset: algorithm('unknown', null) },
];

function algorithm(
  quantum_status: ApiCryptoAsset['quantum_status'],
  quantum_level: ApiCryptoAsset['quantum_level']
): QuantumValue['asset'] {
  return { asset_type: 'algorithm', quantum_status, quantum_level };
}

/** What it means for an asset to be in this kind of code, in the active language. */
export const sourceMeaning = (source: ApiCryptoSource) => akMT(SOURCE_MEANINGS[source]);

/** What a strength rating means, in the active language. */
export const strengthMeaning = (strength: ApiCryptoStrength) => akMT(STRENGTH_MEANINGS[strength]);

/** What an answer of the quantum column means, in the active language. */
export const quantumMeaning = (id: QuantumValue['id']) => akMT(QUANTUM_MEANINGS[id]);

const LEVEL_IDS = ['level0', 'level1', 'level2', 'level3', 'level4', 'level5'] as const;

/**
 * What the quantum rating of one asset means, in the active language.
 *
 * @param asset - The asset it is about.
 * @returns The meaning of its answer in the quantum column.
 */
export function quantumMeaningOf(asset: QuantumValue['asset']): string {
  const { asset_type, quantum_status, quantum_level } = asset;

  switch (quantum_status) {
    case 'not_applicable':
      return quantumMeaning('notApplicable');
    case 'vulnerable':
      return quantumMeaning('level0');
    case 'safe':
      return quantumMeaning(quantum_level === null ? 'safe' : (LEVEL_IDS[quantum_level] ?? 'safe'));
    case 'unknown':
      return quantumMeaning(asset_type === 'protocol' ? 'dependsOnServer' : 'unknown');
  }
}
