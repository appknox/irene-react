import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';

import {
  QuantumHeader,
  SourceHeader,
  StrengthHeader,
  TypeHeader,
} from './components/column-headers';

import { AssetStrengthChip, AssetTypeChip } from './components/asset-chips';
import { QuantumResistance } from './components/quantum-resistance';
import { sourcesLabel } from './labels';

const column = createAkTableColumns<ApiCryptoAsset>();

/** How wide each column is, in their order, for the rows and for what stands in for them. */
export const COLUMN_WIDTHS = {
  name: '27%',
  type: '17%',
  source: '13%',
  strength: '17%',
  quantum: '22%',
  actions: '4%',
} as const;

/**
 * The columns of the list, as the design lays them out.
 *
 * The arrow at the end is a link, so the address of an asset can be copied and opened in a tab
 * of its own. The row opens the asset too, from anywhere on it, and takes the keyboard's focus,
 * so the arrow does not take it twice.
 *
 * @param assetAddress - Gives the address of an asset's page.
 */
export const cryptoAssetColumns = (assetAddress: (assetId: number) => string) =>
  column.columns([
    column.accessor('name', {
      id: 'name',
      header: () => akMT('sbomModule.cbom.column.asset'),
      meta: { width: COLUMN_WIDTHS.name },
      cell: ({ getValue }) => (
        <AkTypography tag="div" breakWord className="font-mono">
          {getValue()}
        </AkTypography>
      ),
    }),

    column.display({
      id: 'type',
      header: () => <TypeHeader />,
      meta: { width: COLUMN_WIDTHS.type },
      cell: ({ row }) => <AssetTypeChip asset={row.original} />,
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
      cell: ({ row }) => <QuantumResistance asset={row.original} />,
    }),

    column.display({
      id: 'actions',
      header: () => <span className="sr-only">{akMT('sbomModule.cbom.column.actions')}</span>,
      meta: { width: COLUMN_WIDTHS.actions, align: 'right' },
      cell: ({ row }) => (
        <a
          href={assetAddress(row.original.id)}
          tabIndex={-1}
          aria-label={akMT('sbomModule.cbom.viewDetails', { name: row.original.name })}
          className="inline-flex text-foreground-muted hover:text-foreground"
        >
          <AkIcon name="material-symbols:chevron-right" className="size-5" />
        </a>
      ),
    }),
  ]);
