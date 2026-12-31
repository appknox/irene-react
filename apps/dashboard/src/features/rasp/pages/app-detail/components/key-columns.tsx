import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspAppKeyRow } from '@irene/api/services/rasp';

import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { CutText, DetailsPlaceholder } from '@/features/rasp/pages/threats/components/table-cells';

const key = createAkTableColumns<ApiRaspAppKeyRow>();

/**
 * The columns of an app's API keys.
 *
 * @param onRevoke - Asks before revoking the key it is given; absent for a member who may not.
 * @returns The columns.
 */
export const keyColumns = (onRevoke: ((row: ApiRaspAppKeyRow) => void) | undefined) =>
  key.columns([
    key.accessor('name', {
      header: () => akMT('rasp.apps.settings.keys.columns.name'),
      meta: { width: '26%' },
      cell: ({ getValue }) => <CutText text={getValue()} />,
    }),

    key.accessor('start', {
      header: () => akMT('rasp.apps.settings.keys.columns.start'),
      meta: { width: '18%' },
      cell: ({ getValue }) => (
        <span className="font-mono">
          {getValue()}
          {akMT('rasp.common.ellipsis')}
        </span>
      ),
    }),

    key.accessor('createdAt', {
      header: () => akMT('rasp.apps.settings.keys.columns.created'),
      meta: { width: '26%' },
      cell: ({ row: { original } }) => (
        <span className="flex min-w-0 flex-col">
          <RaspTimestamp iso={original.createdAt} withRelative={false} />

          <CutText text={original.createdBy || akMT('rasp.common.unknown')} />
        </span>
      ),
    }),

    key.accessor('lastUsedAt', {
      header: () => akMT('rasp.apps.settings.keys.columns.lastUsed'),
      meta: { width: '18%' },
      cell: ({ getValue }) =>
        getValue() ? (
          <RaspTimestamp iso={getValue()} withRelative={false} />
        ) : (
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {akMT('rasp.apps.settings.keys.never')}
          </AkTypography>
        ),
    }),

    ...(onRevoke
      ? [
          key.display({
            id: 'revoke',
            header: () => akMT('rasp.apps.settings.keys.columns.revoke'),
            meta: { width: '12%', placeholder: DetailsPlaceholder },
            cell: ({ row: { original } }) => (
              <AkButton
                variant="outlined"
                color="neutral"
                size="sm"
                aria-label={akMT('rasp.apps.settings.keys.revokeNamed', { name: original.name })}
                onClick={() => onRevoke(original)}
              >
                {akMT('rasp.apps.settings.keys.revoke')}
              </AkButton>
            ),
          }),
        ]
      : []),
  ]);
