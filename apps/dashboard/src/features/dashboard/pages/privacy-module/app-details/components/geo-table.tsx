import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import type { GeoCountry } from '../utils/geo-countries';

const column = createAkTableColumns<GeoCountry>();

const GEO_COLUMNS = column.columns([
  column.accessor('name', {
    header: () => akMT('country'),
    meta: { width: '350px' },

    cell: ({ row }) => (
      <AkTypography noWrap title={row.original.name} data-test-privacy-geo-country>
        {row.original.name}
      </AkTypography>
    ),
  }),

  column.display({
    id: 'risk',
    header: () => akMT('privacyModule.risk'),
    meta: { width: '100px', align: 'center' },
    cell: ({ row }) => <GeoRisk isHighRisk={row.original.isHighRisk} />,
  }),

  column.display({
    id: 'domains',
    header: () => akMT('privacyModule.noOfDomains'),
    meta: { width: '100px', align: 'right' },

    cell: ({ row }) => (
      <AkTypography data-test-privacy-geo-domain-count>{row.original.hosts.length}</AkTypography>
    ),
  }),
]);

interface GeoTableProps {
  countries: GeoCountry[];
  onSelect: (country: GeoCountry) => void;
}

/**
 * The countries the app's servers are in, one row each.
 *
 * The row handles the click rather than a control inside it, since every cell
 * describes the same country and no cell has an action of its own.
 *
 * @param props.countries - The countries the app's servers are in.
 * @param props.onSelect - Opens one country's hosts.
 */
export function GeoTable({ countries, onSelect }: Readonly<GeoTableProps>) {
  return (
    <AkTable
      columns={GEO_COLUMNS}
      data={countries}
      dense
      hoverable
      onRowClick={onSelect}
      getRowId={(country) => country.code}
      caption={akMT('privacyModule.serverLocation')}
      data-test-privacy-geo-table
    />
  );
}

/**
 * The risk chip for one country.
 *
 * @param props.isHighRisk - Whether the organization marks the country high-risk.
 */
function GeoRisk({ isHighRisk }: Readonly<{ isHighRisk: boolean }>) {
  return (
    <AkChip
      size="small"
      color={isHighRisk ? 'error' : 'success'}
      label={isHighRisk ? akMT('high') : akMT('privacyModule.noRisk')}
      className="h-6 w-18.75"
      icon={
        <AkIcon
          name={isHighRisk ? 'material-symbols:warning' : 'material-symbols:check'}
          className="size-3"
        />
      }
      data-test-privacy-geo-risk
    />
  );
}
