import { akMT } from '@irene/translations/intl';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';

import {
  QuantumHeader,
  SourceHeader,
  StrengthHeader,
  TypeHeader,
} from './components/column-headers';

import { AssetStrengthChip } from './components/asset-chips';
import { assetTypeLabel, quantumResistanceLabel, sourcesLabel } from './labels';

const column = createAkTableColumns<ApiCryptoAsset>();

/** How wide each column is, in their order, for the rows and for what stands in for them. */
export const COLUMN_WIDTHS = {
  name: '27%',
  type: '17%',
  source: '16%',
  strength: '17%',
  quantum: '23%',
} as const;

/**
 * The columns of the list, as the design lays them out and as the SBOM and AI BoM tabs look.
 *
 * The name carries the address of the asset's page, which is how the row that was opened is
 * found again when the reader returns.
 *
 * @param assetAddress - Gives the address of an asset's page.
 */
export const cryptoAssetColumns = (assetAddress: (assetId: number) => string) =>
  column.columns([
    column.accessor('name', {
      id: 'name',
      header: () => akMT('sbomModule.cbom.column.name'),
      meta: { width: COLUMN_WIDTHS.name },
      cell: ({ getValue, row }) => (
        <AkTypography tag="div" breakWord data-asset-address={assetAddress(row.original.id)}>
          {getValue()}
        </AkTypography>
      ),
    }),

    column.display({
      id: 'type',
      header: () => <TypeHeader />,
      meta: { width: COLUMN_WIDTHS.type },
      cell: ({ row }) => (
        <AkTypography tag="span">{assetTypeLabel(row.original.asset_type)}</AkTypography>
      ),
    }),

    column.display({
      id: 'source',
      header: () => <SourceHeader />,
      meta: { width: COLUMN_WIDTHS.source },
      cell: ({ row }) => <AkTypography tag="span">{sourcesLabel(row.original)}</AkTypography>,
    }),

    column.display({
      id: 'strength',
      header: () => <StrengthHeader />,
      meta: { width: COLUMN_WIDTHS.strength },
      cell: ({ row }) => <AssetStrengthChip asset={row.original} />,
    }),

    column.display({
      id: 'quantum',
      header: () => <QuantumHeader />,
      meta: { width: COLUMN_WIDTHS.quantum },
      cell: ({ row }) => (
        <AkTypography tag="span">{quantumResistanceLabel(row.original)}</AkTypography>
      ),
    }),
  ]);
