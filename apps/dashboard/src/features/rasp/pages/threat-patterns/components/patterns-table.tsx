import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspPatternRow } from '@irene/api/services/rasp';

import { RaspSeverityChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { formatRaspCount } from '@/features/rasp/utils/format';

const patternColumn = createAkTableColumns<ApiRaspPatternRow>();

const PATTERN_COLUMNS = patternColumn.columns([
  patternColumn.accessor('title', {
    header: () => akMT('rasp.threats.patterns.columns.pattern'),
    meta: { width: '36%' },
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-col gap-0.5">
        <AkTypography tag="span" variant="body2" fontWeight="medium" breakWord>
          {row.original.title}
        </AkTypography>

        <AkTypography tag="span" variant="body2" color="textSecondary" breakWord>
          {row.original.drillFilter.toolSignature
            ? akMT('rasp.threats.patterns.toolSignature', {
                signature: row.original.drillFilter.toolSignature,
              })
            : akMT('rasp.threats.patterns.noToolSignature')}
        </AkTypography>
      </div>
    ),
  }),

  patternColumn.accessor('severity', {
    header: () => akMT('rasp.threats.patterns.columns.severity'),
    meta: { width: '12%' },
    cell: ({ getValue }) => <RaspSeverityChip severity={getValue()} />,
  }),

  patternColumn.accessor('count', {
    header: () => akMT('rasp.threats.patterns.columns.events'),
    meta: { width: '10%', align: 'right' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  patternColumn.accessor('deviceCount', {
    header: () => akMT('rasp.threats.patterns.columns.devices'),
    meta: { width: '10%', align: 'right' },
    cell: ({ getValue }) => formatRaspCount(getValue()),
  }),

  patternColumn.accessor('lastSeen', {
    header: () => akMT('rasp.threats.patterns.columns.lastSeen'),
    meta: { width: '16%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} />,
  }),

  patternColumn.display({
    id: 'drill',
    header: () => <span className="sr-only">{akMT('rasp.threats.patterns.columns.drill')}</span>,
    meta: { width: '16%', align: 'right' },
    cell: ({ row }) => (
      <AkButton variant="outlined" color="neutral" size="sm" asChild>
        <Link
          to="/dashboard/rasp/threats"
          search={{
            threat: row.original.drillFilter.threatId,
            app: row.original.drillFilter.appId,
          }}
          data-test-rasp-pattern-drill={row.original.id}
        >
          {akMT('rasp.threats.patterns.drill')}
        </Link>
      </AkButton>
    ),
  }),
]);

/**
 * The patterns of the window, each with its severity, how many events and
 * devices it holds, when it was last seen, and a drill onto the real events of
 * its threat and app.
 *
 * @param props.patterns - The patterns, as the server clustered them.
 */
export function RaspPatternsTable({ patterns }: Readonly<{ patterns: ApiRaspPatternRow[] }>) {
  return (
    <AkTable
      columns={PATTERN_COLUMNS}
      data={patterns}
      caption={akMT('rasp.threats.patterns.tableCaption')}
      getRowId={(pattern) => pattern.id}
      data-test-rasp-patterns-table
    />
  );
}
