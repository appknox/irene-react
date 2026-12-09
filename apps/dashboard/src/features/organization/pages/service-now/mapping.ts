import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { ApiServiceNowColumn } from '@irene/api/services/integration';

/**
 * The names a key may take before it is written into an object.
 *
 * Both sides of the mapping become keys of the payload, and both are chosen
 * from values the instance supplies, so each is held to an identifier's shape
 * rather than trusted.
 */
const SAFE_KEY_PATTERN = /^[a-zA-Z_]\w*$/;

/** The names that reach an object's prototype rather than the object, which are refused outright. */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** How long the custom table search waits for the typing to stop, as irene waits. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * The Appknox fields a ServiceNow column may be mapped onto.
 *
 * irene's own list, in its order: the order is what the mapping table is drawn
 * in, so it is kept rather than sorted.
 */
export const APPKNOX_SOURCE_KEYS = [
  'vulnerability_name',
  'vulnerability_description',
  'vulnerability_intro',
  'risk',
  'risk_rating',
  'risk_label',
  'state',
  'source_avit_id',
  'cvss_base',
  'cvss_vector',
  'file_name',
] as const;

/** Which ServiceNow column each Appknox field is mapped onto, where one has been chosen. */
export type FieldMapping = Partial<Record<string, string>>;

/** A column as the mapping offers it: what it is called, and the value sent for it. */
export interface ColumnChoice {
  label: string;
  value: string;
  type: string;
}

/** Whether a key is safe to write into an object built from the instance's own names. */
export function isSafeKey(key: string): boolean {
  return SAFE_KEY_PATTERN.test(key) && !DANGEROUS_KEYS.has(key);
}

/**
 * The tables an integration may raise items in.
 *
 * Read when the list is drawn rather than held, so the custom entry follows the
 * locale.
 *
 * @returns The three choices, in irene's order.
 */
export function serviceNowTableChoices() {
  return [
    {
      label: 'sn_vul_app_vulnerable_item',
      value: String(ENUMS.SERVICE_NOW_TABLE_SELECTION.SN_VUL_APP_VULNERABLE_ITEM),
    },
    {
      label: 'sn_vul_vulnerable_item',
      value: String(ENUMS.SERVICE_NOW_TABLE_SELECTION.SN_VUL_VULNERABLE_ITEM),
    },
    {
      label: akMT('serviceNow.customTable'),
      value: String(ENUMS.SERVICE_NOW_TABLE_SELECTION.TABLE_CUSTOM),
    },
  ];
}

/**
 * Whether a table choice is the custom one, which is the only one that is named.
 *
 * @param table - The chosen table, as the select holds it.
 * @returns Whether a table of the instance's own has to be named for it.
 */
export function isCustomTable(table: string | number): boolean {
  return Number(table) === ENUMS.SERVICE_NOW_TABLE_SELECTION.TABLE_CUSTOM;
}

/**
 * What a connected integration's table is called.
 *
 * A custom table is shown by its own name, which the connection carries; the
 * two standard ones are shown by the label they were chosen under.
 *
 * @param tableName - The table the connection holds, which is a choice's value.
 * @param customTableName - The instance's own table, where a custom one was chosen.
 * @returns The name to show.
 */
export function resolveTableName(tableName: string | number, customTableName: string): string {
  if (isCustomTable(tableName)) {
    return customTableName || akMT('serviceNow.customTable');
  }

  /*
    Compared as numbers, as irene compares them: the select holds a choice's value as text
    while the connection returns the number itself, and a strict comparison between
    the two leaves the raw number on screen in place of the table's name.
  */
  const chosen = serviceNowTableChoices().find(
    (choice) => Number(choice.value) === Number(tableName)
  );

  return chosen?.label ?? String(tableName);
}

/**
 * The columns a table offers, as the mapping shows them.
 *
 * @param columns - The columns the instance returned.
 * @returns Each column with the label irene gives it, which names its type beside it.
 */
export function toColumnChoices(columns: ApiServiceNowColumn[]): ColumnChoice[] {
  return columns.map((column) => ({
    label: `${column.column_label} (${column.element})`,
    value: column.element,
    type: column.type ?? 'string',
  }));
}

/**
 * The columns still on offer for one Appknox field.
 *
 * A column maps onto one field at a time, so one already taken is withheld from
 * every other field — except from the field holding it, which would otherwise
 * lose what it is set to.
 *
 * @param columns - Every column the table offers.
 * @param mapping - What has been mapped so far.
 * @param sourceKey - The field the list is being drawn for.
 * @returns The columns that field may still be given.
 */
export function availableColumnsFor(
  columns: ColumnChoice[],
  mapping: FieldMapping,
  sourceKey: string
): ColumnChoice[] {
  const taken = new Set(Object.values(mapping).filter(Boolean));
  const own = mapping[sourceKey];

  return columns.filter((column) => !taken.has(column.value) || column.value === own);
}

/**
 * The mapping as the server takes it: keyed by the ServiceNow column.
 *
 * The screen keys it the other way round, by the Appknox field, because that is
 * the column the table is drawn down. Entries either side of which fail the key
 * check are dropped rather than sent.
 *
 * @param mapping - What the screen holds.
 * @returns The ServiceNow column to Appknox field pairs.
 */
export function buildCustomFieldMapping(mapping: FieldMapping): Record<string, string> {
  const built: Record<string, string> = {};

  for (const [sourceKey, column] of Object.entries(mapping)) {
    if (column && isSafeKey(sourceKey) && isSafeKey(column)) {
      built[column] = sourceKey;
    }
  }

  return built;
}
