import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';
import type { ApiPage } from '@irene/api/utils/pagination';

import { CRYPTO_ASSET_COLUMNS } from '../columns';
import { LoadErrorNotice } from './load-error-notice';
import { CbomNotice } from './notice';
import { CbomRowsSkeleton } from './skeletons';
import { CbomToolbar } from './toolbar';
import type { useCryptoAssetFilters } from '../hooks/use-crypto-asset-filters';

const PAGE_SIZES = [10, 25, 50];

interface AssetListProps {
  assets: UseQueryResult<ApiPage<ApiCryptoAsset>>;
  filters: ReturnType<typeof useCryptoAssetFilters>;
  onOpenAsset: (asset: ApiCryptoAsset, row: HTMLTableRowElement) => void;
}

/**
 * The list of assets, under what narrows it and over what pages through it.
 *
 * @param props.assets - The page of the list being read.
 * @param props.filters - What it is narrowed by, and the ways to change that.
 * @param props.onOpenAsset - Called with the asset whose row was acted on, and the row.
 */
export function AssetList({ assets, filters, onOpenAsset }: Readonly<AssetListProps>) {
  const { request, searchText, narrow, search, clear, openPage } = filters;

  return (
    <>
      <CbomToolbar searchText={searchText} filters={request} onSearch={search} onNarrow={narrow} />

      <AssetRows assets={assets} onOpenAsset={onOpenAsset} onClearFilters={clear} />

      {assets.data !== undefined && assets.data.count > 0 && (
        <AkPagination
          totalItems={assets.data.count}
          limit={request.limit}
          offset={request.offset}
          itemPerPageOptions={PAGE_SIZES}
          perPageLabel={akMT('recordPerPage')}
          tableItemLabel={akMT('sbomModule.cbom.title')}
          onPageChange={openPage}
          onItemPerPageChange={openPage}
        />
      )}
    </>
  );
}

interface AssetRowsProps extends Pick<AssetListProps, 'assets' | 'onOpenAsset'> {
  onClearFilters: () => void;
}

/**
 * The rows themselves, or what stands in for them.
 *
 * @param props.assets - The page of the list being read.
 * @param props.onOpenAsset - Called with the asset whose row was acted on, and the row.
 * @param props.onClearFilters - Called from the notice that nothing matched.
 */
function AssetRows({ assets, onOpenAsset, onClearFilters }: Readonly<AssetRowsProps>) {
  if (assets.isPending || assets.isPlaceholderData) {
    return <CbomRowsSkeleton />;
  }

  if (assets.isLoadingError) {
    return <LoadErrorNotice isRetrying={assets.isFetching} onRetry={() => void assets.refetch()} />;
  }

  if (assets.data.count === 0) {
    return (
      <CbomNotice
        title={akMT('sbomModule.cbom.noResults.title')}
        description={akMT('sbomModule.cbom.noResults.description')}
        action={
          <AkButton variant="outlined" onClick={onClearFilters}>
            {akMT('clearFilters')}
          </AkButton>
        }
      />
    );
  }

  return (
    <AkTable
      columns={CRYPTO_ASSET_COLUMNS}
      data={assets.data.items}
      dense
      hoverable
      caption={akMT('sbomModule.cbom.title')}
      getRowId={(asset) => String(asset.id)}
      onRowClick={(asset, event) => onOpenAsset(asset, event.currentTarget)}
      className="
        min-w-280
        [&_th]:font-semibold [&_th]:text-foreground-muted
        [&_thead_tr]:border-x-0
      "
      data-test-cbom-table
    />
  );
}
