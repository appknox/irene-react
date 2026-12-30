import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomAiSummary, SbomComponent, SbomFile } from '@irene/api/services/sbom';

import {
  isAiBomListFiltered,
  SBOM_PAGE_SIZES,
  type ScanDetailsParams,
} from '@/features/sbom/utils/list-params';

import { sbomAiSummaryQuery } from '@/features/sbom/queries/sbom';
import type { ScanDetailsChange } from '@/features/sbom/utils/scan-details-changes';

import { ComponentSearch } from '../component-search';
import { ScanFiltersContext } from '../filters-context';
import { ListRefused } from '../list-refused';
import { useScanComponents, type ScanComponents } from '../use-scan-components';
import { SbomAiBomDrawer } from './ai-bom-drawer';
import { SbomAiBomNewFeature } from './ai-bom-new-feature';
import { SbomAiBomSummary } from './ai-bom-summary';
import { SbomAiBomTable } from './ai-bom-table';

/** Under the table, when the search or the type leaves nothing. */
function NoMatches() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-1.75 py-8.75"
      data-test-sbom-ai-bom-no-matches
    >
      <NoResult aria-hidden />

      <AkTypography variant="h6">{akMT('sbomModule.noComponentsFoundFilter')}</AkTypography>
    </div>
  );
}

/** Props for the `Listing` component. */
interface ListingProps {
  params: ScanDetailsParams;
  list: ScanComponents;
  summary?: SbomAiSummary | null;
  isPending: boolean;
  isEmpty: boolean;
  onOpen: (component: SbomComponent) => void;
  onChange: (change: ScanDetailsChange) => void;
}

/** The counts, the search and the table with its pagination. */
function Listing({
  params,
  list,
  summary,
  isPending,
  isEmpty,
  onOpen,
  onChange,
}: Readonly<ListingProps>) {
  const isFiltered = isAiBomListFiltered(params);

  return (
    <ScanFiltersContext value={{ params, onChange }}>
      <SbomAiBomSummary summary={summary} />

      <div
        className="
          mt-3.5 flex rounded-t-xs border border-b-0 border-border bg-background px-3.5 py-2.5
        "
      >
        <ComponentSearch
          query={params.query}
          placeholder={akMT('search')}
          onCommit={(query) => onChange({ query, offset: 0 })}
        />
      </div>

      <SbomAiBomTable
        components={list.items}
        isPending={isPending}
        isEmpty={isEmpty}
        /* Under a filter the headings stay, which are what takes the filter off again. */
        isRefused={list.isRefused && !isFiltered}
        onOpen={onOpen}
      />

      {!isPending && !isEmpty && (
        <div>
          {list.isRefused && isFiltered && <ListRefused />}

          {!list.isRefused && list.total === 0 && <NoMatches />}

          {!(list.isRefused && list.total === 0) && (
            <AkPagination
              totalItems={list.total}
              limit={params.limit}
              offset={params.offset}
              itemPerPageOptions={SBOM_PAGE_SIZES}
              onPageChange={({ limit, offset }) => onChange({ limit, offset })}
              onItemPerPageChange={({ limit }) => onChange({ limit, offset: 0 })}
              tableItemLabel={akMT('sbomModule.aiBomComponents')}
              perPageLabel={akMT('recordPerPage')}
            />
          )}
        </div>
      )}
    </ScanFiltersContext>
  );
}

/** Props for the `SbomAiBomList` component. */
interface SbomAiBomListProps {
  file: SbomFile;
  params: ScanDetailsParams;
  onChange: (change: ScanDetailsChange) => void;
}

/**
 * The AI-BOM tab: the AI counts, the search and the list of AI components, a row
 * of which opens its details in a drawer. A scan made before AI detection with
 * nothing to list asks for the app to be uploaded again instead.
 *
 * @param props.file - The completed scan.
 * @param props.params - What the address narrows the view to.
 * @param props.onChange - Called with what a control sets.
 */
export function SbomAiBomList({ file, params, onChange }: Readonly<SbomAiBomListProps>) {
  const [selected, setSelected] = useState<SbomComponent | null>(null);

  /* Read each time the tab is opened; it counts the whole AI-BOM, not the narrowed list. */
  const summary = useQuery({ ...sbomAiSummaryQuery(file.id), refetchOnMount: 'always' });
  const list = useScanComponents(file.id, params);

  const isEmpty =
    !list.isLoading && !list.isRefused && list.total === 0 && !isAiBomListFiltered(params);

  /* A summary that failed is `null`, which counts as supporting AI detection. */
  const isUnsupported = summary.data?.aibomSupported === false;

  /* A summary cached as failed is not `isPending` while it is read again. */
  const isSummaryUnread = summary.isPending || (summary.data === null && summary.isFetching);

  /* An empty list waits for the summary, which decides what stands in for it. */
  const isPending = list.isLoading || (isEmpty && isSummaryUnread);

  return (
    <div data-test-sbom-scan-ai-bom>
      {isEmpty && isUnsupported ? (
        <SbomAiBomNewFeature />
      ) : (
        <Listing
          params={params}
          list={list}
          summary={summary.data}
          isPending={isPending}
          isEmpty={isEmpty}
          onOpen={setSelected}
          onChange={onChange}
        />
      )}

      <SbomAiBomDrawer component={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
