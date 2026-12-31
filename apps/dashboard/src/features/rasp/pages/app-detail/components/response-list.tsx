import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTable } from '@irene/ui/ak-table';

import { TableSkeleton } from '@/components/table-skeleton';
import { RaspFilterSelect } from '@/features/rasp/components/rasp-filter-select';
import { RaspErrorState } from '@/features/rasp/components/rasp-states';

import { raspDraftForAll, type RaspDraftedResponse, type RaspPolicyDraft } from '../policy-draft';
import { raspModuleName } from '../utils';
import { responseColumns } from './response-columns';
import { ResponseDrawer } from './response-drawer';
import { SetAll } from './set-all';

/** How many protections a page may hold; the first is what the list opens with. */
const PAGE_SIZES = [10, 25, 50];

/** Props for `ResponseList`. */
interface ResponseListProps {
  rows: RaspDraftedResponse[];
  isPending: boolean;
  error: Error | null;
  canChange: boolean;
  onRetry: () => void;
  onDraft: (changes: RaspPolicyDraft) => void;
}

/**
 * What each protection of an app does: narrowed by module, a page at a time,
 * and changed one by one in a drawer or all at once. A change only goes into
 * the draft.
 *
 * @param props.rows - The protections, with the draft laid over them.
 * @param props.isPending - Whether they are being read.
 * @param props.error - Why they could not be read.
 * @param props.canChange - Whether the member may change them.
 * @param props.onRetry - Reads them again.
 * @param props.onDraft - Adds changes to the draft.
 */
export function ResponseList({
  rows,
  isPending,
  error,
  canChange,
  onRetry,
  onDraft,
}: Readonly<ResponseListProps>) {
  const [module, setModule] = useState('');
  const [page, setPage] = useState({ limit: PAGE_SIZES[0] ?? 10, offset: 0 });
  const [openId, setOpenId] = useState<string>();
  const columns = useMemo(() => responseColumns(canChange ? setOpenId : undefined), [canChange]);

  const modules = [...new Set(rows.map((row) => row.module))];
  const shown = module ? rows.filter((row) => row.module === module) : rows;
  const caption = akMT('rasp.apps.policyTab.responses.caption');

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RaspFilterSelect
          label={akMT('rasp.apps.policyTab.responses.module')}
          anyLabel={akMT('rasp.apps.policyTab.responses.allModules')}
          value={module}
          options={modules.map((value) => ({ value, label: raspModuleName(value) }))}
          onChange={(next) => {
            setModule(next);
            setPage((held) => ({ ...held, offset: 0 }));
          }}
        />

        {canChange && rows.length > 0 && (
          <SetAll onChoose={(response) => onDraft(raspDraftForAll(rows, response))} />
        )}
      </div>

      <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-background">
        {isPending && (
          <div role="status">
            <span className="sr-only">{akMT('rasp.apps.policyTab.loading')}</span>

            <TableSkeleton columns={columns} caption={caption} className="min-w-200" />
          </div>
        )}

        {error && <RaspErrorState error={error} onRetry={onRetry} />}

        {rows.length > 0 && (
          <>
            <AkTable
              columns={columns}
              data={shown.slice(page.offset, page.offset + page.limit)}
              caption={caption}
              getRowId={(row) => row.id}
              className="min-w-200"
            />

            <AkPagination
              className="mt-0 rounded-none"
              totalItems={shown.length}
              limit={page.limit}
              offset={page.offset}
              itemPerPageOptions={PAGE_SIZES}
              tableItemLabel={akMT('rasp.apps.policyTab.responses.label')}
              perPageLabel={akMT('recordPerPage')}
              onPageChange={setPage}
              onItemPerPageChange={({ limit }) => setPage({ limit, offset: 0 })}
            />
          </>
        )}
      </section>

      <ResponseDrawer
        row={rows.find((row) => row.id === openId)}
        onChange={(change) => openId && onDraft({ [openId]: change })}
        onClose={() => setOpenId(undefined)}
      />
    </>
  );
}
