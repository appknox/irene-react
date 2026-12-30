import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { ASSET_TYPES, assetTypeLabel } from '@/features/sbom/pages/cbom/labels';
import type { ApiCryptoAssetSummary } from '@irene/api/services/sbom';

interface CbomSummaryBarProps {
  summary: Pick<ApiCryptoAssetSummary, 'total' | 'by_type'>;
}

/**
 * How many assets the file holds, then how many of each type.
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
        px-4.25 py-2.25
      "
      data-test-cbom-summary-bar
    >
      <li className="flex items-center gap-1 whitespace-nowrap">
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
            ml-3 flex items-center gap-1 border-l border-divider-strong pl-3 whitespace-nowrap
          "
        >
          <AkTypography tag="span">{assetTypeLabel(type)}</AkTypography>

          {' - '}

          <AkTypography tag="span" fontWeight="bold">
            {summary.by_type[type]}
          </AkTypography>
        </li>
      ))}
    </ul>
  );
}
