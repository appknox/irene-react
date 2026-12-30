import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAssetSummary, ApiCryptoAssetType } from '@irene/api/services/sbom';
import type { IconName } from '@irene/ui/icons/sets';

import { ASSET_TYPES, assetTypeLabel } from '@/features/sbom/pages/cbom/labels';

const ASSET_TYPE_ICONS = {
  algorithm: 'hugeicons:algorithm',
  certificate: 'mdi:file-certificate-outline',
  protocol: 'solar:shield-network-linear',
  key_material: 'material-symbols:key-outline',
} as const satisfies Record<ApiCryptoAssetType, IconName>;

interface CbomSummaryBarProps {
  summary: Pick<ApiCryptoAssetSummary, 'total' | 'by_type'>;
}

/**
 * How many assets the file holds, then how many of each type, drawn as the bars of the SBOM and
 * AI BoM tabs are.
 *
 * A type it holds none of is left out, as the AI BoM tab's bar does.
 *
 * @param props.summary - The counts.
 */
export function CbomSummaryBar({ summary }: Readonly<CbomSummaryBarProps>) {
  const typesFound = ASSET_TYPES.filter((type) => summary.by_type[type] > 0);

  return (
    <ul
      aria-label={akMT('sbomModule.cbom.totalComponents')}
      className="
        flex w-full flex-wrap items-center gap-y-2 rounded-xs border border-border bg-background
        px-3.5 py-1.75
      "
      data-test-cbom-summary-bar
    >
      <li className="flex items-center gap-1.75 whitespace-nowrap">
        <AkIcon name="material-symbols:summarize-outline" className="size-4" />

        <AkTypography tag="span" fontWeight="bold">
          {akMT('sbomModule.cbom.totalComponents')}
        </AkTypography>

        {' - '}

        <AkTypography tag="span" fontWeight="bold">
          {summary.total}
        </AkTypography>
      </li>

      {typesFound.map((type) => (
        <li
          key={type}
          className="
            ml-1.75 flex items-center gap-1.75 whitespace-nowrap
            before:h-4.5 before:w-px before:bg-divider-strong
          "
        >
          <AkIcon name={ASSET_TYPE_ICONS[type]} className="size-4" />

          <AkTypography tag="span">{assetTypeLabel(type)}</AkTypography>

          {' - '}

          <AkTypography tag="span" fontWeight="medium">
            {summary.by_type[type]}
          </AkTypography>
        </li>
      ))}
    </ul>
  );
}
