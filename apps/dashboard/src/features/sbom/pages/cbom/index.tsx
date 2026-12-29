import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';

import type { ApiCryptoAssetListRequest } from '@irene/api/services/sbom';

import { hostDrawsTheWait, useHoldScreenWhile } from '@/embed/screen-wait';
import { cryptoAssetsOptions, cryptoAssetSummaryOptions } from '@/queries/sbom';

import { AssetList } from './components/asset-list';
import { DetectionInfo } from './components/detection-info';
import { IncompleteWarning } from './components/incomplete-warning';
import { LoadErrorNotice } from './components/load-error-notice';
import { NoAssetsNotice } from './components/no-assets-notice';
import { ScanScope } from './components/scan-scope';
import { CbomSkeleton } from './components/skeletons';
import { CbomSummaryBar } from './components/summary-bar';
import { useCryptoAssetFilters } from './hooks/use-crypto-asset-filters';

interface SbomCbomPageProps {
  sbFileId: number | string;
  openedOn: ApiCryptoAssetListRequest;
  onRequestChange: (request: ApiCryptoAssetListRequest) => void;
  assetAddress: (assetId: number) => string;
}

/**
 * The cryptography a scan found in one file: how much of it there is, a list to narrow and
 * open, and how it was detected.
 *
 * The summary is read first. A scan that failed counts nothing, and only the summary's status
 * tells that apart from a file with nothing in it, so no list is asked for until it is known.
 *
 * @param props.sbFileId - The SBOM file to show.
 * @param props.openedOn - The page and the filters its address has.
 * @param props.onRequestChange - Called when either changes, for the address.
 * @param props.assetAddress - Gives the address of an asset's page.
 */
export function SbomCbomPage({
  sbFileId,
  openedOn,
  onRequestChange,
  assetAddress,
}: Readonly<SbomCbomPageProps>) {
  const filters = useCryptoAssetFilters(openedOn, onRequestChange);
  const { openPage } = filters;
  const summary = useQuery(cryptoAssetSummaryOptions(sbFileId));
  const hasAssets = summary.data?.scan_status === 'completed' && summary.data.total > 0;

  const assets = useQuery({
    ...cryptoAssetsOptions(sbFileId, filters.request),
    enabled: hasAssets,
    placeholderData: keepPreviousData,
  });

  const { limit, offset } = filters.request;
  const total = assets.isPlaceholderData ? 0 : (assets.data?.count ?? 0);
  const isPastTheEnd = total > 0 && offset >= total;

  /* A saved address can name a page that the file has no more, such as after a new scan. */
  useEffect(() => {
    if (isPastTheEnd) {
      openPage({ limit, offset: total - 1 - ((total - 1) % limit) });
    }
  }, [isPastTheEnd, limit, openPage, total]);

  const isWaiting = summary.isPending || (hasAssets && (assets.isPending || isPastTheEnd));

  useHoldScreenWhile(isWaiting);

  if (isWaiting && hostDrawsTheWait()) {
    return null;
  }

  if (summary.isPending) {
    return <CbomSkeleton />;
  }

  if (summary.isLoadingError) {
    return (
      <div className="w-full pt-4">
        <Panel>
          <LoadErrorNotice isRetrying={summary.isFetching} onRetry={() => void summary.refetch()} />
        </Panel>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4 pt-4" data-test-cbom>
      {summary.data.is_incomplete && <IncompleteWarning />}

      {hasAssets && <CbomSummaryBar summary={summary.data} />}

      {summary.data.scan_status === 'completed' && <ScanScope />}

      <Panel>
        {hasAssets ? (
          <AssetList assets={assets} filters={filters} assetAddress={assetAddress} />
        ) : (
          <NoAssetsNotice summary={summary.data} />
        )}
      </Panel>

      <DetectionInfo summary={summary.data} />
    </div>
  );
}

/** The white box the list, or what stands in for it, is drawn in. */
function Panel({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="w-full rounded-xs border border-border bg-background">{children}</div>;
}
