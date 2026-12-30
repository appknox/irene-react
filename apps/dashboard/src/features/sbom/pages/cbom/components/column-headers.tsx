import { akMT } from '@irene/translations/intl';
import type { ApiCryptoStrength } from '@irene/api/services/sbom';

import {
  ASSET_TYPES,
  assetTypeFilterLabel,
  quantumResistanceLabel,
  sourceLabel,
  SOURCES,
  strengthFilterLabel,
  STRENGTHS,
} from '@/features/sbom/pages/cbom/labels';

import {
  QUANTUM_VALUES,
  quantumMeaning,
  sourceMeaning,
  strengthMeaning,
} from '@/features/sbom/pages/cbom/meanings';

import { useListFilters } from '@/features/sbom/pages/cbom/filters-context';

import { AssetStrengthChip } from './asset-chips';
import { ColumnFilter } from './column-filter';
import { HeaderWithHint } from './header-with-hint';

/** Best first, as the design explains them. The list and its filter go the other way. */
const STRENGTHS_EXPLAINED: readonly ApiCryptoStrength[] = ['secure', 'review', 'weak'];

/** Names the column on what kind of cryptography an asset is, and narrows the list by it. */
export function TypeHeader() {
  const { filters, narrow } = useListFilters();
  const column = akMT('sbomModule.cbom.column.type');

  return (
    <span className="flex items-center gap-1 font-semibold whitespace-nowrap">
      <ColumnFilter
        column={column}
        options={ASSET_TYPES}
        optionLabel={assetTypeFilterLabel}
        value={filters.asset_type}
        onChange={(asset_type) => narrow({ asset_type })}
      />

      {column}
    </span>
  );
}

/** Names the column on whose code an asset is in, narrows the list by it and explains each answer. */
export function SourceHeader() {
  const { filters, narrow } = useListFilters();
  const column = akMT('sbomModule.cbom.column.source');

  return (
    <HeaderWithHint
      label={column}
      filter={
        <ColumnFilter
          column={column}
          options={SOURCES}
          optionLabel={sourceLabel}
          value={filters.source}
          onChange={(source) => narrow({ source })}
        />
      }
      summary={akMT('sbomModule.cbom.hint.source.summary')}
      values={SOURCES.map((source) => ({
        id: source,
        value: sourceLabel(source),
        meaning: sourceMeaning(source),
      }))}
    />
  );
}

/** Names the column on how an asset holds up today, narrows the list by it and explains each rating. */
export function StrengthHeader() {
  const { filters, narrow } = useListFilters();
  const column = akMT('sbomModule.cbom.column.strength');

  return (
    <HeaderWithHint
      label={column}
      filter={
        <ColumnFilter
          column={column}
          options={STRENGTHS}
          optionLabel={strengthFilterLabel}
          value={filters.strength}
          onChange={(strength) => narrow({ strength })}
        />
      }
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
