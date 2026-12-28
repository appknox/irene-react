import { akMT } from '@irene/translations/intl';
import type { ApiCryptoStrength } from '@irene/api/services/sbom';

import {
  QUANTUM_VALUES,
  quantumMeaning,
  sourceMeaning,
  strengthMeaning,
} from '@/features/sbom/pages/cbom/meanings';

import { quantumResistanceLabel, sourceLabel, SOURCES } from '@/features/sbom/pages/cbom/labels';

import { AssetStrengthChip } from './asset-chips';
import { HeaderWithHint } from './header-with-hint';

/** Best first, as the design explains them. The list and its filter go the other way. */
const STRENGTHS_EXPLAINED: readonly ApiCryptoStrength[] = ['secure', 'review', 'weak'];

/** Names the column on whose code an asset is in, and explains each answer. */
export function SourceHeader() {
  return (
    <HeaderWithHint
      label={akMT('sbomModule.cbom.column.source')}
      summary={akMT('sbomModule.cbom.hint.source.summary')}
      values={SOURCES.map((source) => ({
        id: source,
        value: sourceLabel(source),
        meaning: sourceMeaning(source),
      }))}
    />
  );
}

/** Names the column on how an asset holds up today, and explains each rating. */
export function StrengthHeader() {
  return (
    <HeaderWithHint
      label={akMT('sbomModule.cbom.column.strength')}
      summary={akMT('sbomModule.cbom.hint.strength.summary')}
      values={STRENGTHS_EXPLAINED.map((strength) => ({
        id: strength,
        value: <AssetStrengthChip asset={{ strength }} />,
        meaning: strengthMeaning(strength),
      }))}
    />
  );
}

/** Names the column on how an asset holds up against a quantum computer, and explains each level. */
export function QuantumHeader() {
  return (
    <HeaderWithHint
      label={akMT('sbomModule.cbom.column.quantum')}
      summary={akMT('sbomModule.cbom.hint.quantum.summary')}
      values={QUANTUM_VALUES.map(({ id, asset }) => ({
        id,
        value: quantumResistanceLabel(asset),
        meaning: quantumMeaning(id),
      }))}
    />
  );
}
