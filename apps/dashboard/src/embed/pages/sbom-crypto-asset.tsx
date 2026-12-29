import { z } from 'zod';

import { CryptoAssetPage } from '@/features/sbom/pages/crypto-asset';
import { CRYPTO_ASSET_TABS } from '@/features/sbom/pages/crypto-asset/tabs';

const idSchema = z.union([z.string().min(1), z.number()]);

type PageProps = Parameters<typeof CryptoAssetPage>[0];

/* What the host has to hand in, checked because it is not part of this app's build. */
const propsSchema = z.object({
  sbFileId: idSchema,
  assetId: idSchema,
  packageName: z.string().catch(''),
  listAddress: z.string().min(1),
  tab: z.enum(CRYPTO_ASSET_TABS).catch('overview'),
  onTabChange: z.custom<PageProps['onTabChange']>((value) => typeof value === 'function'),
});

/**
 * The page of one asset of a file's CBOM, under the host's breadcrumbs.
 *
 * @param props.sbFileId - The SBOM file the asset was found in.
 * @param props.assetId - The asset to show.
 * @param props.packageName - What the app is called.
 * @param props.listAddress - Where the list of the file is.
 * @param props.tab - The tab the address names.
 * @param props.onTabChange - Called with the tab to put in the address.
 */
export function SbomCryptoAsset(props: Readonly<Record<string, unknown>>) {
  const page = propsSchema.parse(props);

  return <CryptoAssetPage key={page.assetId} {...page} />;
}
