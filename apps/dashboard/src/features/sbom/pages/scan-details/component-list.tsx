import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomComponent, SbomFile } from '@irene/api/services/sbom';

import {
  isScanListFiltered,
  SBOM_PAGE_SIZES,
  type ScanDetailsParams,
} from '@/features/sbom/utils/list-params';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';
import { viewTabChange, type ScanDetailsChange } from '@/features/sbom/utils/scan-details-changes';
import { isReachabilityRunning } from '@/relations/sbom';

import { SbomComponentTable } from './component-table';
import { ScanFiltersContext } from './filters-context';
import { ListRefused } from './list-refused';
import type { ScanComponents } from './use-scan-components';

/** Under the table, when the search or a filter leaves nothing. */
function NoMatches({ query }: Readonly<{ query: string }>) {
  const searched = query.trim();

  return (
    <div className="flex flex-col items-center justify-center gap-1.75 py-8.75">
      <NoResult aria-hidden />

      <AkTypography variant="h5" data-test-sbom-component-no-matches-title>
        {searched
          ? akMT('sbomModule.noComponentsMatch', { query: searched })
          : akMT('sbomModule.componentListEmptyText.title')}
      </AkTypography>

      <AkTypography color="textSecondary" className="w-[600px] max-w-full text-center">
        {akMT('sbomModule.noComponentsFoundFilter')}
      </AkTypography>
    </div>
  );
}

/** What an empty list with no filter says, in each view. */
function emptyText(file: SbomFile, isInsights: boolean, onViewComplete: () => void) {
  if (!isInsights) {
    return {
      emptyTitle: akMT('sbomModule.componentListEmptyText.title'),
      emptyDescription: akMT('sbomModule.componentListEmptyText.description'),
    };
  }

  const key = isReachabilityRunning(file) ? 'inProgress' : 'empty';

  return {
    emptyTitle: akMT(`sbomModule.reachabilityInsights.${key}Title`),
    emptyDescription: akMT(`sbomModule.reachabilityInsights.${key}Description`),
    emptyAction: (
      <AkButton className="mt-1.75" onClick={onViewComplete} data-test-sbom-component-view-complete>
        {akMT('sbomModule.reachabilityInsights.viewComplete')}
      </AkButton>
    ),
  };
}

/** Props for the `SbomComponentList` component. */
interface SbomComponentListProps {
  file: SbomFile;
  params: ScanDetailsParams;
  list: ScanComponents;
  showReachability: boolean;
  onChange: (change: ScanDetailsChange) => void;
}

/**
 * A page of the scan's components with its column filters and pagination. A row
 * opens the component, on insights its reachability insight.
 *
 * @param props.file - The scan.
 * @param props.params - What the address narrows the view to.
 * @param props.list - The page of components.
 * @param props.showReachability - Whether the scan has reachability to show.
 * @param props.onChange - Called with what a filter or the pagination sets.
 */
export function SbomComponentList({
  file,
  params,
  list,
  showReachability,
  onChange,
}: Readonly<SbomComponentListProps>) {
  const navigation = useSbomNavigation();
  const isInsights = params.view === 'insights';
  const isFiltered = isScanListFiltered(params);
  const isEmpty = !list.isLoading && !list.isRefused && list.total === 0 && !isFiltered;

  const open = (component: SbomComponent) => {
    const target = {
      projectId: file.projectId,
      fileId: file.id,
      componentId: component.id,
      parentId: '0',
    };

    navigation.open(
      isInsights
        ? { page: 'componentInsights', ...target }
        : { page: 'componentDetails', tab: 'overview', ...target }
    );
  };

  return (
    <ScanFiltersContext value={{ params, onChange }}>
      <div data-test-sbom-component-list>
        <SbomComponentTable
          view={params.view}
          file={file}
          showReachability={showReachability}
          components={list.items}
          isPending={list.isLoading}
          isEmpty={isEmpty}
          /* Under a filter the headings stay, which are what takes the filter off again. */
          isRefused={list.isRefused && !isFiltered}
          empty={emptyText(file, isInsights && showReachability, () =>
            onChange(viewTabChange('complete', params))
          )}
          onOpen={open}
        />

        {!list.isLoading && !isEmpty && (
          <div>
            {list.isRefused && isFiltered && <ListRefused />}

            {!list.isRefused && list.total === 0 && <NoMatches query={params.query} />}

            {!(list.isRefused && list.total === 0) && (
              <AkPagination
                totalItems={list.total}
                limit={params.limit}
                offset={params.offset}
                itemPerPageOptions={SBOM_PAGE_SIZES}
                onPageChange={({ limit, offset }) => onChange({ limit, offset })}
                onItemPerPageChange={({ limit }) => onChange({ limit, offset: 0 })}
                tableItemLabel={akMT('sbomModule.components')}
                perPageLabel={akMT('recordPerPage')}
              />
            )}
          </div>
        )}
      </div>
    </ScanFiltersContext>
  );
}
