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
import { openAsset, returnToOpenedRow } from '@/features/sbom/pages/cbom/open-asset';

import { LoadErrorNotice } from './load-error-notice';
import { CbomNotice } from './notice';
import { CbomRowsSkeleton } from './skeletons';
import { CbomToolbar } from './toolbar';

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
    <Fragment>
      <CbomToolbar searchText={searchText} filters={request} onSearch={search} onNarrow={narrow} />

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
    </Fragment>
  );
}

interface AssetRowsProps extends Pick<AssetListProps, 'assets' | 'assetAddress'> {
  onClearFilters: () => void;
}

/**
 * The rows themselves, or what stands in for them.
 *
 * @param props.assets - The page of the list being read.
 * @param props.assetAddress - Gives the address of an asset's page.
 * @param props.onClearFilters - Called from the notice that nothing matched.
 */
function AssetRows({ assets, assetAddress, onClearFilters }: Readonly<AssetRowsProps>) {
  const columns = useMemo(() => cryptoAssetColumns(assetAddress), [assetAddress]);

  /* A page past the last one has no rows but does have a count. The last one is on its way. */
  const isPastTheEnd = assets.data?.items.length === 0 && assets.data.count > 0;

  if (assets.isPending || assets.isPlaceholderData || isPastTheEnd) {
    return <CbomRowsSkeleton />;
  }

  if (assets.isLoadingError) {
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
    <div ref={returnToOpenedRow}>
      <AkTable
        columns={columns}
        data={assets.data.items}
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
    </div>
  );
}
