import { Fragment, useMemo } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';
import type { ApiPage } from '@irene/api/utils/pagination';

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  type useCryptoAssetFilters,
} from '@/features/sbom/pages/cbom/hooks/use-crypto-asset-filters';

import { cryptoAssetColumns } from '@/features/sbom/pages/cbom/columns';
import { CryptoAssetFiltersContext } from '@/features/sbom/pages/cbom/filters-context';
import { openAsset, returnToOpenedRow } from '@/features/sbom/pages/cbom/open-asset';

import { LoadErrorNotice } from './load-error-notice';
import { CbomNotice } from './notice';
import { CbomRowsSkeleton } from './skeletons';
import { CbomToolbar } from './toolbar';

/* The same one each time, as the table builds its rows anew for another. */
const NO_ROWS: ApiCryptoAsset[] = [];

interface AssetListProps {
  assets: UseQueryResult<ApiPage<ApiCryptoAsset>>;
  filters: ReturnType<typeof useCryptoAssetFilters>;
  assetAddress: (assetId: number) => string;
}

/**
 * The list of assets, under what narrows it and over what pages through it.
 *
 * @param props.assets - The page of the list being read.
 * @param props.filters - What it is narrowed by, and the ways to change that.
 * @param props.assetAddress - Gives the address of an asset's page.
 */
export function AssetList({ assets, filters, assetAddress }: Readonly<AssetListProps>) {
  const { request, searchText, narrow, search, clear, openPage } = filters;
  const total = assets.data?.count ?? 0;

  /* A reader who chose shorter pages keeps the control, or could not get the longer ones back. */
  const hasPages = total > Math.min(request.limit, DEFAULT_PAGE_SIZE);

  return (
    <CryptoAssetFiltersContext value={{ filters: request, narrow }}>
      <CbomToolbar searchText={searchText} onSearch={search} />

      <AssetRows assets={assets} assetAddress={assetAddress} onClearFilters={clear} />

      {hasPages && (
        <AkPagination
          totalItems={total}
          limit={request.limit}
          offset={request.offset}
          itemPerPageOptions={[...PAGE_SIZES]}
          perPageLabel={akMT('recordPerPage')}
          tableItemLabel={akMT('sbomModule.cbom.title')}
          onPageChange={openPage}
          onItemPerPageChange={openPage}
        />
      )}
    </CryptoAssetFiltersContext>
  );
}

interface AssetRowsProps extends Pick<AssetListProps, 'assets' | 'assetAddress'> {
  onClearFilters: () => void;
}

/**
 * The rows under their headers, or the headers over what stands in for the rows.
 *
 * The headers hold the filters, so they stay while a page is read, where nothing matches and
 * where a request failed. A reader could not undo a filter otherwise.
 *
 * @param props.assets - The page of the list being read.
 * @param props.assetAddress - Gives the address of an asset's page.
 * @param props.onClearFilters - Called from the notice that nothing matched.
 */
function AssetRows({ assets, assetAddress, onClearFilters }: Readonly<AssetRowsProps>) {
  const columns = useMemo(() => cryptoAssetColumns(assetAddress), [assetAddress]);

  /* A page past the last one has no rows but does have a count. The last one is on its way. */
  const isPastTheEnd = assets.data?.items.length === 0 && assets.data.count > 0;
  const isWaiting = assets.isPending || assets.isPlaceholderData || isPastTheEnd;
  const rows = isWaiting ? NO_ROWS : (assets.data?.items ?? NO_ROWS);

  return (
    <Fragment>
      <div ref={rows.length > 0 ? returnToOpenedRow : undefined}>
        <AkTable
          columns={columns}
          data={rows}
          dense
          hoverable
          caption={akMT('sbomModule.cbom.title')}
          getRowId={(asset) => String(asset.id)}
          onRowClick={(asset, event) => openAsset(assetAddress(asset.id), event)}
          className="
            min-w-280
            [&_th]:font-semibold [&_th]:text-foreground-muted
            [&_thead_tr]:border-x-0
          "
          data-test-cbom-table
        />
      </div>

      {isWaiting ? (
        <CbomRowsSkeleton />
      ) : (
        <UnderTheRows assets={assets} onClearFilters={onClearFilters} />
      )}
    </Fragment>
  );
}

/**
 * How many rows there are, or why there are none.
 *
 * @param props.assets - The page of the list, once it was read or could not be.
 * @param props.onClearFilters - Called from the notice that nothing matched.
 */
function UnderTheRows({
  assets,
  onClearFilters,
}: Readonly<Pick<AssetRowsProps, 'assets' | 'onClearFilters'>>) {
  if (assets.data === undefined) {
    return <LoadErrorNotice isRetrying={assets.isFetching} onRetry={() => void assets.refetch()} />;
  }

  if (assets.data.items.length === 0) {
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
    <AkTypography
      variant="body2"
      color="textSecondary"
      className="border-t border-border px-4.25 py-2.25"
    >
      {akMT('sbomModule.cbom.shownOfTotal', {
        shown: assets.data.items.length,
        total: assets.data.count,
      })}
    </AkTypography>
  );
}
