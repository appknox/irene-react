import { useMemo, useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAuditRow } from '@irene/api/services/rasp';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { formatRaspCount } from '@/features/rasp/utils/format';

import {
  AUDIT_ANY,
  auditActionStatus,
  auditFilterOptions,
  filterAuditEntries,
  NO_AUDIT_FILTERS,
  type AuditFilters,
} from '../utils';

/** One entry, with the index it was read at, since the log carries no id of its own. */
type AuditEntry = ApiRaspAuditRow & { index: number };

const auditColumn = createAkTableColumns<AuditEntry>();

const AUDIT_COLUMNS = auditColumn.columns([
  auditColumn.accessor('at', {
    header: () => akMT('rasp.settings.audit.log.columns.when'),
    meta: { width: '16%' },
    cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
  }),

  auditColumn.accessor('actorId', {
    header: () => akMT('rasp.settings.audit.log.columns.actor'),
    meta: { width: '15%' },
    cell: ({ row }) => (
      <div className="flex flex-col">
        <AkTypography tag="span" variant="body2" className="font-mono" title={row.original.actorId}>
          {row.original.actorId?.slice(0, 12) || akMT('rasp.common.none')}
        </AkTypography>

        <AkTypography tag="span" variant="body2" color="textSecondary">
          {row.original.actorKind}
        </AkTypography>
      </div>
    ),
  }),

  auditColumn.accessor('action', {
    header: () => akMT('rasp.settings.audit.log.columns.action'),
    meta: { width: '19%' },
    cell: ({ row }) => {
      const status = auditActionStatus(row.original);

      return status ? (
        <RaspStatusChip status={status} label={row.original.action} />
      ) : (
        <RaspTag label={row.original.action} mono />
      );
    },
  }),

  auditColumn.accessor('entityId', {
    header: () => akMT('rasp.settings.audit.log.columns.entity'),
    meta: { width: '20%' },
    cell: ({ row }) => (
      <AkTypography
        tag="span"
        variant="body2"
        color="textSecondary"
        className="font-mono break-all"
        title={row.original.entityId}
      >
        {row.original.entityType ? `${row.original.entityType}:` : ''}
        {(row.original.entityId ?? '').slice(0, 16)}
      </AkTypography>
    ),
  }),

  auditColumn.accessor('reason', {
    header: () => akMT('rasp.settings.audit.log.columns.details'),
    meta: { width: '30%' },
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        {row.original.reason && (
          <AkTypography tag="span" variant="body2">
            {row.original.reason}
          </AkTypography>
        )}

        {row.original.details && Object.keys(row.original.details).length > 0 && (
          <AkTypography
            tag="span"
            variant="body2"
            color="textSecondary"
            className="font-mono text-sm break-all"
          >
            {JSON.stringify(row.original.details)}
          </AkTypography>
        )}
      </div>
    ),
  }),
]);

/** Props for a select of the filter row. */
interface FilterSelectProps {
  id: string;
  label: string;
  anyLabel: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

/**
 * One select of the filter row, its first option matching everything.
 *
 * @param props - The select's id, label, value, options and change handler.
 */
function FilterSelect({
  id,
  label,
  anyLabel,
  value,
  options,
  onChange,
}: Readonly<FilterSelectProps>) {
  return (
    <div className="flex w-60 flex-col gap-1">
      <AkLabel id={`${id}-label`} size="small">
        {label}
      </AkLabel>

      <AkSelect value={value} onValueChange={onChange}>
        <AkSelectTrigger aria-labelledby={`${id}-label`} className="h-9 w-full">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          <AkSelectItem value={AUDIT_ANY}>{anyLabel}</AkSelectItem>

          {options.map((option) => (
            <AkSelectItem key={option} value={option}>
              {option}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}

/**
 * The loaded audit entries, newest first, narrowed by actor, action, entity
 * and day. The filters work on the entries already read; the line under the
 * table says how many of them pass.
 *
 * @param props.entries - The loaded entries.
 */
export function RaspAuditLogTable({ entries }: Readonly<{ entries: ApiRaspAuditRow[] }>) {
  const [filters, setFilters] = useState<AuditFilters>(NO_AUDIT_FILTERS);
  const options = useMemo(() => auditFilterOptions(entries), [entries]);

  const rows = useMemo(
    () =>
      filterAuditEntries(
        entries.map((entry, index) => ({ ...entry, index })),
        filters
      ),
    [entries, filters]
  );

  const set = (field: keyof AuditFilters) => (value: string) =>
    setFilters({ ...filters, [field]: value });

  return (
    <div className="flex flex-col" data-test-rasp-audit-log>
      <div className="flex flex-wrap items-end gap-4 px-4 py-3">
        <div className="flex w-60 flex-col gap-1">
          <AkLabel htmlFor="rasp-audit-actor" size="small">
            {akMT('rasp.settings.audit.log.actor')}
          </AkLabel>

          <AkInput
            id="rasp-audit-actor"
            value={filters.actor}
            maxLength={128}
            placeholder={akMT('rasp.settings.audit.log.actorPlaceholder')}
            onChange={(event) => set('actor')(event.target.value)}
          />
        </div>

        <FilterSelect
          id="rasp-audit-action"
          label={akMT('rasp.settings.audit.log.action')}
          anyLabel={akMT('rasp.settings.audit.log.allActions')}
          value={filters.action}
          options={options.actions}
          onChange={set('action')}
        />

        <FilterSelect
          id="rasp-audit-entity"
          label={akMT('rasp.settings.audit.log.entity')}
          anyLabel={akMT('rasp.settings.audit.log.allEntities')}
          value={filters.entity}
          options={options.entities}
          onChange={set('entity')}
        />

        {(['from', 'to'] as const).map((bound) => (
          <div key={bound} className="flex w-40 flex-col gap-1">
            <AkLabel htmlFor={`rasp-audit-${bound}`} size="small">
              {akMT(`rasp.settings.audit.log.${bound}`)}
            </AkLabel>

            <AkInput
              id={`rasp-audit-${bound}`}
              type="date"
              value={filters[bound]}
              onChange={(event) => set(bound)(event.target.value)}
            />
          </div>
        ))}
      </div>

      <AkTable
        columns={AUDIT_COLUMNS}
        data={rows}
        caption={akMT('rasp.settings.audit.log.title')}
        getRowId={(row) => String(row.index)}
        emptyState={<RaspEmptyState title={akMT('rasp.settings.audit.log.noMatch')} />}
      />

      <AkTypography
        variant="body2"
        color="textSecondary"
        className="px-4 py-3"
        data-test-rasp-audit-shown
      >
        {akMT('rasp.settings.audit.log.shown', {
          shown: formatRaspCount(rows.length),
          loaded: formatRaspCount(entries.length),
        })}
      </AkTypography>
    </div>
  );
}
