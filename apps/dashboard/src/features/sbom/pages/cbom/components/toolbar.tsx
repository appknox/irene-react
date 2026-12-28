import {
  ASSET_TYPES,
  assetTypeFilterLabel,
  sourceLabel,
  SOURCES,
  strengthFilterLabel,
  STRENGTHS,
} from '@/features/sbom/pages/cbom/labels';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';
import type { CryptoAssetFilters } from '@/features/sbom/pages/cbom/hooks/use-crypto-asset-filters';

import { FilterSelect } from './filter-select';

interface CbomToolbarProps {
  searchText: string;
  filters: CryptoAssetFilters;
  onSearch: (text: string) => void;
  onNarrow: (filters: CryptoAssetFilters) => void;
}

/**
 * The search field and the three filters over the list.
 *
 * @param props.searchText - What the search field reads.
 * @param props.filters - What the list is narrowed by.
 * @param props.onSearch - Called with the text as it is typed.
 * @param props.onNarrow - Called with the filter that changed.
 */
export function CbomToolbar({
  searchText,
  filters,
  onSearch,
  onNarrow,
}: Readonly<CbomToolbarProps>) {
  return (
    <div className="flex flex-wrap items-center gap-2.25 px-4.25 py-3" data-test-cbom-toolbar>
      <AkInput
        type="search"
        aria-label={akMT('sbomModule.cbom.searchPlaceholder')}
        placeholder={akMT('sbomModule.cbom.searchPlaceholder')}
        value={searchText}
        onChange={(event) => onSearch(event.target.value)}
        wrapperClassName="
          w-75
          *:data-[slot=input-field]:h-8 *:data-[slot=input-field]:rounded-xs
          *:data-[slot=input-field]:border-border *:data-[slot=input-field]:shadow-none
        "
        data-test-cbom-search
      />

      <FilterSelect
        label={akMT('sbomModule.cbom.column.type')}
        allLabel={akMT('sbomModule.cbom.allAssetTypes')}
        options={ASSET_TYPES}
        optionLabel={assetTypeFilterLabel}
        value={filters.asset_type}
        onChange={(asset_type) => onNarrow({ asset_type })}
      />

      <FilterSelect
        label={akMT('sbomModule.cbom.column.source')}
        allLabel={akMT('sbomModule.cbom.allSources')}
        options={SOURCES}
        optionLabel={sourceLabel}
        value={filters.source}
        onChange={(source) => onNarrow({ source })}
      />

      <FilterSelect
        label={akMT('sbomModule.cbom.column.strength')}
        allLabel={akMT('sbomModule.cbom.allStrengths')}
        options={STRENGTHS}
        optionLabel={strengthFilterLabel}
        value={filters.strength}
        onChange={(strength) => onNarrow({ strength })}
      />
    </div>
  );
}
