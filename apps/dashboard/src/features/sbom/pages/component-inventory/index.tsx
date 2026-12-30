import { useQuery } from '@tanstack/react-query';
import { Fragment, useRef, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTypography } from '@irene/ui/ak-typography';
import ComponentSearch from '@irene/ui/svgs/component-search.svg?react';
import type { SbomInventoryComponent } from '@irene/api/services/sbom';

import {
  INVENTORY_MIN_SEARCH_LENGTH,
  inventoryListParams,
  SBOM_PAGE_SIZES,
  type InventoryParams,
} from '@/features/sbom/utils/list-params';

import { useListAnswer } from '@/features/sbom/hooks/use-list-answer';
import { sbomInventoryQuery } from '@/features/sbom/queries/sbom';

import { SbomInventoryDetailsDrawer } from './details-drawer';
import { SbomInventoryTable } from './inventory-table';
import { SbomInventorySearchBar } from './search-bar';
import { SbomInventoryTypeFilter } from './type-filter';
import { useInventoryExport } from './use-inventory-export';
import { useInventoryView } from './use-inventory-view';

/** What stands in for the list until there is enough to search for. */
function SearchPrompt() {
  return (
    <div
      className="
        flex h-125 w-full flex-col items-center justify-center gap-4.5 border border-border
        bg-background
      "
      data-test-sbom-inventory-prompt
    >
      <ComponentSearch aria-hidden data-test-sbom-inventory-prompt-svg />

      <div className="flex max-w-full flex-col items-center gap-1.75">
        <AkTypography variant="h5" tag="h2">
          {akMT('sbomModule.componentInventory.searchPromptTitle')}
        </AkTypography>

        <AkTypography color="textSecondary" align="center" className="w-150 max-w-full">
          {akMT('sbomModule.componentInventory.searchPromptDescription')}
        </AkTypography>
      </div>
    </div>
  );
}

/** Props for the `SbomComponentInventoryPage` component. */
interface SbomComponentInventoryPageProps {
  /** The search, the type and the page the list is on, as the host keeps them. */
  params: InventoryParams;
  /** Called with the params the user changed the list to; the host writes them to its address. */
  onParamsChange: (next: InventoryParams) => void;
}

/**
 * The components of every app, searched by name: a type filter, a table of what
 * was found and its pages. A row opens a drawer on the component, the apps that
 * hold it and their export.
 *
 * Nothing is asked below three characters; a prompt stands in for the list.
 * Every change of search, type or page size goes back to the first page.
 *
 * @param props.params - The list's limit, offset, search and type.
 * @param props.onParamsChange - Called with the params after a change.
 */
export function SbomComponentInventoryPage({
  params,
  onParamsChange,
}: Readonly<SbomComponentInventoryPageProps>) {
  const { asked, text, isTyping, setText, change } = useInventoryView(params, onParamsChange);
  const [selected, setSelected] = useState<SbomInventoryComponent | null>(null);
  const openedRow = useRef<HTMLElement | null>(null);

  /* Held by the page, so closing the drawer leaves an export running. */
  const { isExporting, startExport } = useInventoryExport();

  const components = useQuery(sbomInventoryQuery(inventoryListParams(asked)));

  const { total, isRefused } = useListAnswer(
    components,
    JSON.stringify([asked.query, asked.componentType])
  );

  /* Drawn from the key that makes the text long enough until its own answer is there. */
  const isLoading = isTyping || components.isPending || components.isPlaceholderData;
  const isSearchable = text.trim().length >= INVENTORY_MIN_SEARCH_LENGTH;

  return (
    <div className="flex w-full flex-col" data-test-sbom-inventory-page>
      <div className="pt-3.5 pb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      <header
        className="
          mb-5.25 flex w-full flex-col gap-1 border border-border bg-background px-5.25 py-3.5
        "
      >
        <AkTypography variant="h5" tag="h1" data-test-sbom-inventory-title>
          {akMT('sbomModule.componentInventory.title')}
        </AkTypography>

        <AkTypography variant="body2" color="textSecondary" data-test-sbom-inventory-description>
          {akMT('sbomModule.componentInventory.description')}
        </AkTypography>
      </header>

      <SbomInventorySearchBar
        text={text}
        onTextChange={setText}
        onClear={() => change({ query: '', offset: 0 })}
      >
        <SbomInventoryTypeFilter
          type={asked.componentType}
          onTypeChange={(componentType) => change({ componentType, offset: 0 })}
        />
      </SbomInventorySearchBar>

      {isSearchable ? (
        <Fragment>
          <SbomInventoryTable
            components={components.data?.items ?? []}
            isEmpty={total === 0}
            isRefused={isRefused}
            isPending={isLoading}
            onOpen={(component, row) => {
              openedRow.current = row;
              setSelected(component);
            }}
          />

          {!isLoading && total > 0 && (
            <AkPagination
              totalItems={total}
              limit={asked.limit}
              offset={asked.offset}
              itemPerPageOptions={SBOM_PAGE_SIZES}
              onPageChange={({ limit, offset }) => change({ limit, offset })}
              onItemPerPageChange={({ limit }) => change({ limit, offset: 0 })}
              tableItemLabel={akMT('sbomModule.components')}
              perPageLabel={akMT('recordPerPage')}
            />
          )}
        </Fragment>
      ) : (
        <SearchPrompt />
      )}

      <SbomInventoryDetailsDrawer
        component={selected}
        isExporting={isExporting}
        onExport={startExport}
        onClose={() => setSelected(null)}
        onReturnFocus={() => openedRow.current?.focus()}
      />
    </div>
  );
}
