import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';

import { RASP_MESSAGE_LANGUAGES, type RaspMessageKeyRow } from '../utils';

/** Props for `RaspMessagesTable`. */
interface RaspMessagesTableProps {
  rows: RaspMessageKeyRow[];
  canDelete: boolean;
  isDeleting: boolean;
  onDelete: (language: string, key: string) => void;
}

const keyColumn = createAkTableColumns<RaspMessageKeyRow>();

/**
 * The texts of an app, a row per key and a column per language. A language
 * with no text for a key reads as missing: the device shows the safe fallback
 * there and counts it.
 *
 * @param props.rows - The keys, with their texts.
 * @param props.canDelete - Whether the member may delete a text.
 * @param props.isDeleting - Whether a deletion is in flight.
 * @param props.onDelete - Deletes one key's text in one language.
 */
export function RaspMessagesTable({
  rows,
  canDelete,
  isDeleting,
  onDelete,
}: Readonly<RaspMessagesTableProps>) {
  const columns = keyColumn.columns([
    keyColumn.accessor('key', {
      header: () => akMT('rasp.policy.messages.columns.key'),
      meta: { width: canDelete ? '16%' : '25%' },
      cell: ({ getValue }) => (
        <AkTypography tag="span" variant="body2" className="font-mono break-all">
          {getValue()}
        </AkTypography>
      ),
    }),

    ...RASP_MESSAGE_LANGUAGES.map((language) =>
      keyColumn.display({
        id: language,
        header: () => language.toUpperCase(),
        meta: { width: canDelete ? '22%' : '25%' },
        cell: ({ row }) => {
          const entry = row.original.texts.find((text) => text.language === language);

          return entry ? (
            <AkTypography tag="span" variant="body2" breakWord>
              {entry.text}
            </AkTypography>
          ) : (
            <RaspStatusChip status="warned" label={akMT('rasp.policy.messages.missing')} />
          );
        },
      })
    ),

    ...(canDelete
      ? [
          keyColumn.display({
            id: 'delete',
            header: () => akMT('rasp.policy.messages.columns.delete'),
            meta: { width: '18%' },
            cell: ({ row }) => (
              <div className="flex flex-wrap gap-1">
                {row.original.texts.map((entry) => (
                  <AkButton
                    key={entry.language}
                    variant="text"
                    color="neutral"
                    size="xs"
                    disabled={isDeleting}
                    aria-label={akMT('rasp.policy.messages.deleteText', {
                      language: entry.language,
                      key: entry.key,
                    })}
                    onClick={() => onDelete(entry.language, entry.key)}
                  >
                    <AkIcon name="material-symbols:delete-outline" />
                    {entry.language}
                  </AkButton>
                ))}
              </div>
            ),
          }),
        ]
      : []),
  ]);

  return (
    <AkTable
      columns={columns}
      data={rows}
      caption={akMT('rasp.policy.messages.tableCaption')}
      getRowId={(row) => row.key}
      emptyState={<RaspEmptyState title={akMT('rasp.policy.messages.noMatch')} />}
    />
  );
}
