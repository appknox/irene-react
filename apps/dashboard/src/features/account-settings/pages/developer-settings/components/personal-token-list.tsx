import { useQuery } from '@tanstack/react-query';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import ProjectListEmpty from '@irene/ui/svgs/project-list-empty.svg?react';
import type { ApiPersonalToken } from '@irene/api/services/personal-token';

import { personalTokensOptions } from '@/features/account-settings/queries/personal-token';

import { CopyToken } from './copy-token';
import { RevokeToken } from './revoke-token';

const tokenColumn = createAkTableColumns<ApiPersonalToken>();

/* Widths are fixed in pixels, so a long name or key truncates rather than widening the table. */
const TOKEN_COLUMNS = tokenColumn.columns([
  tokenColumn.accessor('name', {
    header: () => akMT('name'),
    meta: { width: '150px' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" title={getValue()} noWrap>
        {getValue()}
      </AkTypography>
    ),
  }),

  tokenColumn.accessor('created', {
    header: () => akMT('created'),
    meta: { width: '120px' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" noWrap>
        {formatDateTime(getValue(), 'mediumDate')}
      </AkTypography>
    ),
  }),

  tokenColumn.accessor('key', {
    header: () => akMT('personalTokenKey'),
    meta: { width: '350px' },
    cell: ({ getValue }) => (
      <AkTypography tag="span" title={getValue()} noWrap className="font-mono text-md">
        {getValue()}
      </AkTypography>
    ),
  }),

  tokenColumn.display({
    id: 'copy',
    header: () => akMT('copy'),
    meta: { align: 'center' },
    cell: ({ row }) => <CopyToken tokenKey={row.original.key} tokenName={row.original.name} />,
  }),

  tokenColumn.display({
    id: 'delete',
    header: () => akMT('delete'),
    meta: { align: 'center' },
    cell: ({ row }) => <RevokeToken token={row.original} />,
  }),
]);

/* The real columns with their cells replaced, so no header or width moves when the tokens land. */
const TOKEN_SKELETON_COLUMNS = tokenColumn.columns(
  TOKEN_COLUMNS.map((column, index) =>
    tokenColumn.display({
      id: `skeleton-${index}`,
      header: column.header,
      meta: column.meta,
      cell: () => <AkSkeleton height="14px" />,
    })
  )
);

/** Rows to draw those columns against. Three, as the list usually holds a few. */
const SKELETON_ROWS: ApiPersonalToken[] = Array.from({ length: 3 }, (_unused, index) => ({
  id: String(index),
  name: '',
  key: '',
  created: '',
}));

/**
 * The account's API tokens: the newest ten with their keys, the table's own
 * shape while they are read, and where to make one when there are none.
 */
export function PersonalTokenList() {
  const { data: tokens = [], isPending } = useQuery(personalTokensOptions());

  if (isPending) {
    return (
      <AkTable
        columns={TOKEN_SKELETON_COLUMNS}
        data={SKELETON_ROWS}
        dense
        borderColor="dark"
        caption={akMT('personalAccessTokens')}
        getRowId={(token) => token.id}
        wrapperClassName="max-w-212.5"
        aria-busy
        data-test-personal-token-table-skeleton
      />
    );
  }

  if (tokens.length === 0) {
    return <NoTokensYet />;
  }

  return (
    <AkTable
      columns={TOKEN_COLUMNS}
      data={tokens}
      dense
      borderColor="dark"
      caption={akMT('personalAccessTokens')}
      getRowId={(token) => token.id}
      wrapperClassName="max-w-212.5"
      data-test-personal-token-table
    />
  );
}

/** Says there is no token yet, and where the one control that makes one is. */
function NoTokensYet() {
  return (
    <div
      className="
        flex w-full max-w-212.5 flex-col items-center gap-1.75 rounded-sm border
        border-divider-strong px-7 py-12.25
      "
      data-test-personal-token-empty
    >
      <ProjectListEmpty width="155px" height="63px" aria-hidden="true" />

      <div className="flex flex-col items-center gap-1">
        <AkTypography tag="h5" variant="body1" fontWeight="medium">
          {akMT('personalAccessTokenEmptyTitle')}
        </AkTypography>

        <AkTypography variant="body2" align="center" className="max-w-86.25">
          {akMT('personalAccessTokenEmptyDescription')}
        </AkTypography>
      </div>
    </div>
  );
}
