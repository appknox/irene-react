import { getApiErrorPayload } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';

import type {
  ApiLunaError,
  ApiSavedReportColumn,
  ApiSavedReportViewConfig,
} from '@irene/api/services/saved-report';

/**
 * What Luna said went wrong, since its messages are written for the reader.
 *
 * @param error - Whatever the request rejected with.
 * @param fallback - What to say when Luna gave no message, such as "Please try again" for a preview.
 * @returns Luna's message, or the generic one when it gave none.
 */
export function getLunaErrorMessage(error: unknown, fallback = akMT('somethingWentWrong')) {
  return getApiErrorPayload<ApiLunaError>(error)?.message || fallback;
}

/**
 * The columns a saved report shows, in its order.
 *
 * A view that names no columns shows the report's defaults, as generated; a
 * name the report no longer has is skipped rather than drawn empty.
 *
 * @param columns - Every column the report can show.
 * @param viewConfig - The saved view settings.
 * @returns The columns to draw.
 */
export function getVisibleColumns(
  columns: ApiSavedReportColumn[],
  viewConfig: ApiSavedReportViewConfig
): ApiSavedReportColumn[] {
  if (!viewConfig.columns) {
    const defaults = columns.filter((column) => column.is_default);

    return defaults.length > 0 ? defaults : columns;
  }

  const byField = new Map(columns.map((column) => [column.field, column]));

  return viewConfig.columns.flatMap((field) => byField.get(field) ?? []);
}

/**
 * A cell's value as text, so a missing value is blank rather than "null".
 *
 * @param value - The value in the row.
 * @returns The text to show.
 */
export function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  return Array.isArray(value) ? value.join(', ') : String(value);
}
