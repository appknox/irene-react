import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiCryptoAsset } from '@irene/api/services/sbom';

import { AssetStrengthChip, AssetTypeChip } from './components/asset-chips';
import { HeaderWithHint } from './components/header-with-hint';
import { QuantumResistance } from './components/quantum-resistance';
import { sourcesLabel } from './labels';

const column = createAkTableColumns<ApiCryptoAsset>();

/**
 * The columns of the list, as the design lays them out.
 *
 * The arrow at the end does nothing of its own: the click reaches the row, which opens the
 * asset from anywhere on it. It is there to say so, and to give a screen reader a control to
 * name. The row already takes the keyboard's focus, so the arrow does not take it twice.
 */
export const CRYPTO_ASSET_COLUMNS = column.columns([
  column.accessor('name', {
    header: () => akMT('sbomModule.cbom.column.asset'),
    meta: { width: '34%' },
    cell: ({ getValue }) => (
      <AkTypography tag="div" breakWord className="font-mono">
        {getValue()}
      </AkTypography>
    ),
  }),

  column.display({
    id: 'type',
    header: () => akMT('sbomModule.cbom.column.type'),
    meta: { width: '12%' },
    cell: ({ row }) => <AssetTypeChip asset={row.original} />,
  }),

  column.display({
    id: 'source',
    header: () => (
      <HeaderWithHint
        label={akMT('sbomModule.cbom.column.source')}
        hint={akMT('sbomModule.cbom.hint.source')}
      />
    ),
    meta: { width: '15%' },
    cell: ({ row }) => <AkTypography tag="span">{sourcesLabel(row.original)}</AkTypography>,
  }),

  column.display({
    id: 'strength',
    header: () => (
      <HeaderWithHint
        label={akMT('sbomModule.cbom.column.strength')}
        hint={akMT('sbomModule.cbom.hint.strength')}
      />
    ),
    meta: { width: '15%' },
    cell: ({ row }) => <AssetStrengthChip asset={row.original} />,
  }),

  column.display({
    id: 'quantum',
    header: () => (
      <HeaderWithHint
        label={akMT('sbomModule.cbom.column.quantum')}
        hint={akMT('sbomModule.cbom.hint.quantum')}
      />
    ),
    meta: { width: '20%' },
    cell: ({ row }) => <QuantumResistance asset={row.original} />,
  }),

  column.display({
    id: 'actions',
    header: () => <span className="sr-only">{akMT('sbomModule.cbom.column.actions')}</span>,
    meta: { width: '4%', align: 'right' },
    cell: ({ row }) => (
      <AkIconButton
        size="small"
        tabIndex={-1}
        aria-label={akMT('sbomModule.cbom.viewDetails', { name: row.original.name })}
        className="p-0 text-foreground-muted"
      >
        <AkIcon name="material-symbols:chevron-right" />
      </AkIconButton>
    ),
  }),
]);
