import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import type { GeoCountry } from '../geo';
import { GeoRowContext, useGeoRow } from './geo-row-context';

const column = createAkTableColumns<GeoCountry>();

const GEO_COLUMNS = column.columns([
  column.accessor('name', {
    header: () => akMT('country'),
    meta: { width: '50%' },
    cell: ({ row }) => <GeoCountryName country={row.original} />,
  }),

  column.display({
    id: 'risk',
    header: () => akMT('privacyModule.risk'),
    meta: { width: '25%' },
    cell: ({ row }) => <GeoRisk isHighRisk={row.original.isHighRisk} />,
  }),

  column.display({
    id: 'domains',
    header: () => akMT('privacyModule.noOfDomains'),
    meta: { width: '25%' },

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
 * The countries the app reaches, one row each.
 *
 * @param props.countries - The countries the app reaches.
 * @param props.onSelect - Opens one country's hosts.
 */
export function GeoTable({ countries, onSelect }: Readonly<GeoTableProps>) {
  return (
    <GeoRowContext value={{ onSelect }}>
      <AkTable
        columns={GEO_COLUMNS}
        data={countries}
        dense
        hoverable
        getRowId={(country) => country.code}
        caption={akMT('privacyModule.serverLocation')}
        data-test-privacy-geo-table
      />
    </GeoRowContext>
  );
}

/**
 * The country a row is about, which is also the way into it.
 *
 * @param props.country - The country and the hosts reached in it.
 */
function GeoCountryName({ country }: Readonly<{ country: GeoCountry }>) {
  const { onSelect } = useGeoRow();

  return (
    <button
      type="button"
      onClick={() => onSelect(country)}
      className="cursor-pointer truncate text-left hover:underline"
      title={country.name}
      data-test-privacy-geo-country
    >
      <AkTypography noWrap>{country.name}</AkTypography>
    </button>
  );
}

/**
 * How a country is regarded, which is either a concern or not one.
 *
 * @param props.isHighRisk - Whether the organization treats the country as a concern.
 */
function GeoRisk({ isHighRisk }: Readonly<{ isHighRisk: boolean }>) {
  return (
    <AkChip
      size="small"
      color={isHighRisk ? 'error' : 'success'}
      label={isHighRisk ? akMT('high') : akMT('privacyModule.noRisk')}
      icon={
        <AkIcon
          name={isHighRisk ? 'material-symbols:warning' : 'material-symbols:check'}
          className="size-4"
        />
      }
      data-test-privacy-geo-risk
    />
  );
}
