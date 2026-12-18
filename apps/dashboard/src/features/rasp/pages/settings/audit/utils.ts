import type { ApiRaspAuditRow } from '@irene/api/services/rasp';
import type { RaspStatus } from '@/features/rasp/components/rasp-status-chip';

/** The filter's value for every action or every entity. */
export const AUDIT_ANY = 'all';

/** The audit log's filters, as the member set them. */
export interface AuditFilters {
  actor: string;
  action: string;
  entity: string;
  from: string;
  to: string;
}

export const NO_AUDIT_FILTERS: AuditFilters = {
  actor: '',
  action: AUDIT_ANY,
  entity: AUDIT_ANY,
  from: '',
  to: '',
};

/**
 * What an approval's state means: approved (which is executed) is green,
 * pending waits, refused is red, and anything else, expired among them, is off.
 *
 * @param state - The approval's state, as the server names it.
 * @returns The chip's meaning.
 */
export function approvalStatus(state: string): RaspStatus {
  switch (state) {
    case 'approved':
      return 'ok';

    case 'pending':
      return 'warned';

    case 'refused':
      return 'blocked';

    default:
      return 'off';
  }
}

/**
 * What an audit action means, as the console it replaces read it: a refusal,
 * or any entry carrying a reason, is red; an acceptance green; anything else
 * neutral.
 *
 * @param row - The entry.
 * @returns The chip's meaning, or null for a neutral tag.
 */
export function auditActionStatus(row: Pick<ApiRaspAuditRow, 'action' | 'reason'>) {
  if (row.action.includes('refused') || row.reason) {
    return 'blocked';
  }

  return row.action.includes('accepted') ? 'ok' : null;
}

/**
 * The actions and entity types the loaded entries carry, sorted, so the
 * filters offer only values that match something.
 *
 * @param entries - The loaded entries.
 * @returns The distinct actions and entity types.
 */
export function auditFilterOptions(entries: readonly ApiRaspAuditRow[]) {
  const distinct = (values: (string | undefined)[]) =>
    [...new Set(values.filter((value): value is string => Boolean(value)))].sort();

  return {
    actions: distinct(entries.map((row) => row.action)),
    entities: distinct(entries.map((row) => row.entityType)),
  };
}

/**
 * Narrows the loaded entries: the actor's id or kind contains the text, the
 * action and entity type match, and the entry's day falls between the bounds,
 * both included.
 *
 * @param entries - The loaded entries.
 * @param filters - The filters.
 * @returns The entries that pass.
 */
export function filterAuditEntries<TEntry extends ApiRaspAuditRow>(
  entries: readonly TEntry[],
  filters: Readonly<AuditFilters>
) {
  const actor = filters.actor.trim().toLowerCase();

  return entries.filter((row) => {
    const day = row.at?.slice(0, 10) ?? '';
    const actorText = `${row.actorId ?? ''} ${row.actorKind ?? ''}`.toLowerCase();

    return (
      (!actor || actorText.includes(actor)) &&
      (filters.action === AUDIT_ANY || row.action === filters.action) &&
      (filters.entity === AUDIT_ANY || row.entityType === filters.entity) &&
      (!filters.from || day >= filters.from) &&
      (!filters.to || day <= filters.to)
    );
  });
}
