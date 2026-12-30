import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import ComponentSearch from '@irene/ui/svgs/component-search.svg?react';
import type { SbomInventoryComponent } from '@irene/api/services/sbom';

import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { SbomListState } from '@/features/sbom/components/list-state';
import { inventoryTypeText } from '@/features/sbom/utils/inventory-labels';
import { inventoryDisplayName, inventoryDisplayVersion } from '@/relations/sbom';

const column = createAkTableColumns<SbomInventoryComponent>();

/** A value cut to the width of its column, whole in its title. */
function TextCell({ value }: Readonly<{ value: string }>) {
  return (
    <AkTypography noWrap title={value}>
      {value}
    </AkTypography>
  );
}

/*
  irene's widths, with the 100px its table gives a column that sets none. They are
  shared out in proportion over the whole table.
*/
const columns = column.columns([
  column.display({
    id: 'name',
    header: () => akMT('sbomModule.componentName'),
    meta: { width: '300px' },
    cell: ({ row }) => <TextCell value={inventoryDisplayName(row.original)} />,
  }),

  column.display({
    id: 'type',
    header: () => akMT('sbomModule.componentType'),
    meta: { width: '100px' },
    cell: ({ row }) => <TextCell value={inventoryTypeText(row.original)} />,
  }),

  column.display({
    id: 'version',
    header: () => akMT('sbomModule.componentVersion'),
    meta: { width: '100px' },
    cell: ({ row }) => <TextCell value={inventoryDisplayVersion(row.original)} />,
  }),

  column.display({
    id: 'status',
    header: () => akMT('status'),
    meta: { width: '100px' },
    cell: ({ row }) => <SbomComponentStatus component={row.original} className="flex-wrap" />,
  }),
]);

/** Props for the `SbomInventoryTable` component. */
interface SbomInventoryTableProps {
  components: SbomInventoryComponent[];
  /** Whether the search found nothing on any page. */
  isEmpty: boolean;
  /** Whether the server refused the page. */
  isRefused: boolean;
  isPending: boolean;
  /** Called with the component whose row was opened, and the row, to give focus back to. */
  onOpen: (component: SbomInventoryComponent, row: HTMLElement) => void;
}

/**
 * The components found, one row each, or the loading, empty and refused states
 * that stand in for them. The whole row opens the component.
 *
 * @param props.components - The page of components.
 * @param props.isEmpty - Whether the search found nothing. A page past the last is not that.
 * @param props.isRefused - Whether the server refused the page.
 * @param props.isPending - Whether the page is being read.
 * @param props.onOpen - Called with the component whose row was opened.
 */
export function SbomInventoryTable({
  components,
  isEmpty,
  isRefused,
  isPending,
  onOpen,
}: Readonly<SbomInventoryTableProps>) {
  return (
    <SbomListState
      isEmpty={isEmpty || isRefused}
      isPending={isPending}
      emptyTitle={
        isRefused
          ? akMT('errorCouldNotLoadData')
          : akMT('sbomModule.componentInventory.noResultsTitle')
      }
      emptyDescription={
        isRefused ? undefined : akMT('sbomModule.componentInventory.noResultsDescription')
      }
      emptyDescriptionClassName="w-150 max-w-full text-center"
      illustration={<ComponentSearch aria-hidden data-test-sbom-inventory-empty-svg />}
    >
      <AkTable
        columns={columns}
        data={components}
        hoverable
        getRowId={({ id }) => id}
        caption={akMT('sbomModule.componentInventory.title')}
        wrapperClassName="bg-background"
        onRowClick={(component, event) => onOpen(component, event.currentTarget)}
        data-test-sbom-inventory-table
      />
    </SbomListState>
  );
}
