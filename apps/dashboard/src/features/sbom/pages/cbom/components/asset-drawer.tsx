import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';

import { cryptoAssetOptions } from '@/queries/sbom';

import { AssetDetails } from './asset-details';

interface AssetDrawerProps {
  sbFileId: number | string;
  asset: ApiCryptoAsset;
  isOpen: boolean;
  onClose: () => void;
  onClosed: () => void;
}

/**
 * Everything known about one row of the list, beside the list.
 *
 * It names the asset from the row at once and reads the rest, so opening one never waits on a
 * request.
 *
 * @param props.sbFileId - The SBOM file the asset was found in.
 * @param props.asset - The row it was opened from.
 * @param props.isOpen - Whether it is open. The asset outlives it, so it slides out still full.
 * @param props.onClosed - Called once it is gone, to put the focus back where it was.
 */
export function AssetDrawer({
  sbFileId,
  asset,
  isOpen,
  onClose,
  onClosed,
}: Readonly<AssetDrawerProps>) {
  return (
    <AkDrawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent
        className="w-160"
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          /* Left alone, the drawer looks for a trigger of its own, and drops the focus without one. */
          event.preventDefault();
          onClosed();
        }}
        data-test-cbom-asset-drawer
      >
        <AkDrawerHeader title={akMT('sbomModule.cbom.details.title')} closeLabel={akMT('close')} />

        <AkDrawerBody className="flex flex-col gap-3.5 px-5.25 py-5.25">
          <div className="rounded-xs border border-border px-3.5 py-3.5">
            <AkTypography tag="h2" variant="h6" className="font-mono break-all">
              {asset.name}
            </AkTypography>
          </div>

          <LoadedDetails sbFileId={sbFileId} assetId={asset.id} />
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}

interface LoadedDetailsProps {
  sbFileId: number | string;
  assetId: number;
}

/**
 * Reads an asset's details, and says so where it cannot.
 *
 * @param props.sbFileId - The SBOM file the asset was found in.
 * @param props.assetId - The asset to read.
 */
function LoadedDetails({ sbFileId, assetId }: Readonly<LoadedDetailsProps>) {
  const details = useQuery(cryptoAssetOptions(sbFileId, assetId));

  if (details.isPending) {
    return <DetailsSkeleton />;
  }

  if (details.isLoadingError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 py-12 text-center"
        data-test-cbom-details-error
      >
        <AkTypography color="textSecondary">
          {akMT('sbomModule.cbom.details.loadError')}
        </AkTypography>

        <AkButton
          variant="outlined"
          loading={details.isFetching}
          onClick={() => void details.refetch()}
        >
          {akMT('retry')}
        </AkButton>
      </div>
    );
  }

  return <AssetDetails asset={details.data} />;
}

/** Stands in for the details while they are on their way. */
function DetailsSkeleton() {
  return (
    <div
      role="status"
      aria-label={akMT('loading')}
      className="flex flex-col gap-4 rounded-xs border border-border p-3.5"
      data-test-cbom-details-skeleton
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex gap-4">
          <AkSkeleton width="30%" height="1.25rem" />

          <AkSkeleton width="55%" height="1.25rem" />
        </div>
      ))}
    </div>
  );
}
