import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkTabs, AkTabsContent, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail } from '@irene/api/services/sbom';

import { hostDrawsTheWait, useHoldScreenWhile } from '@/embed/screen-wait';
import { assetTypeLabel } from '@/features/sbom/pages/cbom/labels';
import { cryptoAssetOptions } from '@/queries/sbom';

import { AssetFacts } from './components/asset-facts';
import { CurrentStrength } from './components/current-strength';
import { DetailSection } from './components/detail-section';
import { DetectedIn } from './components/detected-in';
import { LoadFailure } from './components/load-failure';
import { QuantumSecurity } from './components/quantum-security';
import { CryptoAssetSkeleton } from './components/skeleton';
import type { CryptoAssetTab } from './tabs';

interface CryptoAssetPageProps {
  sbFileId: number | string;
  assetId: number | string;
  packageName: string;
  listAddress: string;
  tab: CryptoAssetTab;
  onTabChange: (tab: CryptoAssetTab) => void;
}

/**
 * Everything known about one asset of a file's CBOM.
 *
 * The open tab is the host's to keep, as it is part of the address.
 *
 * @param props.sbFileId - The SBOM file the asset was found in.
 * @param props.assetId - The asset to show.
 * @param props.packageName - What the app is called.
 * @param props.listAddress - Where the list of the file is.
 * @param props.tab - The open tab.
 * @param props.onTabChange - Called with the tab to open.
 */
export function CryptoAssetPage({
  sbFileId,
  assetId,
  packageName,
  listAddress,
  tab,
  onTabChange,
}: Readonly<CryptoAssetPageProps>) {
  const details = useQuery(cryptoAssetOptions(sbFileId, assetId));

  useHoldScreenWhile(details.isPending);

  if (details.isPending) {
    return hostDrawsTheWait() ? null : <CryptoAssetSkeleton />;
  }

  if (details.isLoadingError) {
    return (
      <LoadFailure
        error={details.error}
        listAddress={listAddress}
        isRetrying={details.isFetching}
        onRetry={() => void details.refetch()}
      />
    );
  }

  const asset = details.data;

  return (
    <div className="flex w-full flex-col gap-5" data-test-crypto-asset>
      <div className="rounded-xs border border-border bg-background px-3.5 py-4">
        <AkTypography tag="h1" variant="h6" breakWord className="font-mono">
          {`${assetTypeLabel(asset.asset_type).toLowerCase()} :: ${asset.name}`}
        </AkTypography>
      </div>

      <AkTabs
        value={tab}
        onValueChange={(value) => onTabChange(value === 'quantum' ? value : 'overview')}
      >
        <AkTabsList>
          <AkTabsTrigger value="overview">{akMT('sbomModule.cbom.details.overview')}</AkTabsTrigger>

          <AkTabsTrigger value="quantum">{akMT('sbomModule.cbom.column.quantum')}</AkTabsTrigger>
        </AkTabsList>

        <AkTabsContent value="overview">
          <Overview asset={asset} packageName={packageName} />
        </AkTabsContent>

        <AkTabsContent value="quantum">
          <QuantumSecurity asset={asset} />
        </AkTabsContent>
      </AkTabs>
    </div>
  );
}

interface OverviewProps {
  asset: ApiCryptoAssetDetail;
  packageName: string;
}

/**
 * What an asset is, where it is and how it holds up today.
 *
 * @param props.asset - The asset it is about.
 * @param props.packageName - What the app is called.
 */
function Overview({ asset, packageName }: Readonly<OverviewProps>) {
  return (
    <div className="flex flex-col gap-5">
      <AssetFacts asset={asset} />

      {asset.guide && (
        <DetailSection title={akMT('sbomModule.cbom.details.overview')}>
          <AkTypography className="p-3.5">{asset.guide.overview}</AkTypography>
        </DetailSection>
      )}

      <DetectedIn asset={asset} packageName={packageName} />

      <CurrentStrength asset={asset} />
    </div>
  );
}
