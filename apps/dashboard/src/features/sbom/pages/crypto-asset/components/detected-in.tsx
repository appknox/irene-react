import type { ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetDetail } from '@irene/api/services/sbom';

import { AssetStrengthChip } from '@/features/sbom/pages/cbom/components/asset-chips';
import { sourceLabel } from '@/features/sbom/pages/cbom/labels';
import { librariesOf } from '@/features/sbom/pages/crypto-asset/places';

import { CodeContext } from './code-context';
import { DetailSection } from './detail-section';
import { FirstFew } from './first-few';
import { Occurrences } from './occurrences';

/* How many libraries the tree opens on. A hash can be in every SDK of an app. */
const LIBRARIES_SHOWN_AT_FIRST = 5;

interface DetectedInProps {
  asset: ApiCryptoAssetDetail;
  packageName: string;
}

/**
 * Where in the app an asset is: under which library, at which places and in which calls.
 *
 * The server lists only so many places, and all of this is about those. A line says so where
 * there are more.
 *
 * @param props.asset - The asset, with where it was found.
 * @param props.packageName - What the app is called.
 */
export function DetectedIn({ asset, packageName }: Readonly<DetectedInProps>) {
  const { occurrences, occurrences_count } = asset;
  const isEveryPlaceListed = occurrences_count <= occurrences.length;

  if (occurrences.length === 0) {
    return null;
  }

  return (
    <DetailSection title={akMT('sbomModule.cbom.details.detectedIn')}>
      <AssetTree asset={asset} packageName={packageName} />

      <div className="flex flex-col gap-4.5 px-3.5 pt-2 pb-3.5">
        {!isEveryPlaceListed && (
          <AkTypography variant="body2" color="textSecondary">
            {akMT('sbomModule.cbom.details.shownOfTotal', {
              shown: occurrences.length,
              total: occurrences_count,
            })}
          </AkTypography>
        )}

        <Occurrences asset={asset} />

        <CodeContext places={occurrences} canCount={isEveryPlaceListed} />
      </div>
    </DetailSection>
  );
}

/**
 * The app, the libraries in it that have the asset, and the asset under each.
 *
 * @param props.asset - The asset, with where it was found.
 * @param props.packageName - What the app is called.
 */
function AssetTree({ asset, packageName }: Readonly<DetectedInProps>) {
  return (
    <details open className="group/tree" data-test-crypto-asset-tree>
      <summary
        className="
          flex cursor-pointer list-none items-center gap-1.75 border-y border-border bg-neutral-50
          px-3.5 py-1.75
          [&::-webkit-details-marker]:hidden
        "
      >
        <AkIcon
          name="material-symbols:expand-more"
          className="size-4 -rotate-90 group-open/tree:rotate-0"
        />

        <AkTypography tag="span" fontWeight="medium" breakWord className="font-mono">
          {packageName || sourceLabel('app_code')}
        </AkTypography>
      </summary>

      <div className="flex flex-col px-3.5 pt-1 pb-2">
        <FirstFew
          items={librariesOf(asset.occurrences, packageName)}
          limit={LIBRARIES_SHOWN_AT_FIRST}
          label={akMT('sbomModule.cbom.details.detectedIn')}
        >
          {(libraries) => (
            <ul className="ml-7 border-l border-border">
              {libraries.map((library) =>
                library === '' ? (
                  <AssetNode key="app" asset={asset} />
                ) : (
                  <Branch key={library}>
                    <AkTypography tag="span" breakWord className="font-mono">
                      {library}
                    </AkTypography>

                    <ul className="mt-1 ml-2 border-l border-border">
                      <AssetNode asset={asset} />
                    </ul>
                  </Branch>
                )
              )}
            </ul>
          )}
        </FirstFew>
      </div>
    </details>
  );
}

/** One line of the tree, joined to the rule on its left. */
function Branch({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <li
      className="
        relative py-1 pl-7
        before:absolute before:top-3.75 before:left-0 before:h-px before:w-5 before:bg-border
      "
    >
      {children}
    </li>
  );
}

/**
 * The asset itself, marked as what the page is about.
 *
 * @param props.asset - The asset.
 */
function AssetNode({ asset }: Readonly<Pick<DetectedInProps, 'asset'>>) {
  return (
    <Branch>
      <span className="flex flex-wrap items-center gap-2">
        <AkTypography
          tag="span"
          fontWeight="medium"
          breakWord
          className="rounded-xs bg-black px-1.5 py-0.75 font-mono text-white"
        >
          {asset.name}
        </AkTypography>

        <AssetStrengthChip asset={asset} />
      </span>
    </Branch>
  );
}
