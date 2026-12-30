import { useMemo, type ComponentProps } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomComponent, SbomFile } from '@irene/api/services/sbom';

import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { SbomListState } from '@/features/sbom/components/list-state';
import { componentListPurl } from '@/features/sbom/utils/purl';
import { isMLModel } from '@/relations/sbom';
import type { ScanDetailsView } from '@/features/sbom/utils/list-params';

import { ComponentTypeHeader, DependencyTypeHeader, ReachabilityHeader } from './column-headers';
import { ReachabilityCell, ReachabilityCountsCell } from './reachability-cells';

const column = createAkTableColumns<SbomComponent>();

/** The text of a cell, cut off with the whole of it on hover. */
const Text = ({ value }: Readonly<{ value: string }>) => (
  <AkTypography noWrap title={value}>
    {value}
  </AkTypography>
);

/** The type of a component: "ML Model", its type capitalised, or a dash. */
function typeOf({ type }: SbomComponent) {
  if (isMLModel(type)) {
    return akMT('sbomModule.mlModel');
  }

  return type ? type.charAt(0).toUpperCase() + type.slice(1) : '-';
}

const dependencyColumn = () =>
  column.display({
    id: 'dependency-type',
    header: DependencyTypeHeader,
    meta: { width: '100px' },
    cell: ({ row }) => (
      <AkTypography tag="span" data-test-sbom-component-dependency-type>
        {row.original.isDependency
          ? akMT('dependencyTypes.transitive')
          : akMT('dependencyTypes.direct')}
      </AkTypography>
    ),
  });

const statusColumn = () =>
  column.display({
    id: 'status',
    header: () => akMT('status'),
    meta: { width: '100px' },
    cell: ({ row }) => <SbomComponentStatus component={row.original} />,
  });

/*
  A column with no width of its own is given 100px. Every row on
  insights is a vulnerable library, so it has no type column and names a row by its purl.
*/
const insightsColumns = (file: SbomFile) =>
  column.columns([
    column.display({
      id: 'purl',
      header: () => akMT('sbomModule.componentName'),
      meta: { width: '220px' },
      cell: ({ row }) => {
        const purl = componentListPurl(row.original);

        return (
          <AkTypography
            title={purl}
            className="font-mono break-all [font-variant-ligatures:none]"
            data-test-sbom-component-purl
          >
            {purl}
          </AkTypography>
        );
      },
    }),
    statusColumn(),
    column.display({
      id: 'reachability-counts',
      header: () => akMT('sbomModule.reachability.title'),
      meta: { width: '100px' },
      cell: ({ row }) => <ReachabilityCountsCell component={row.original} file={file} />,
    }),
    dependencyColumn(),
  ]);

const completeColumns = (file: SbomFile, showReachability: boolean) => {
  const columns = [
    column.display({
      id: 'name',
      header: () => akMT('sbomModule.componentName'),
      meta: { width: '150px' },
      cell: ({ row }) => <Text value={row.original.name || '-'} />,
    }),
    column.display({
      id: 'type',
      header: ComponentTypeHeader,
      meta: { width: '100px' },
      cell: ({ row }) => <Text value={typeOf(row.original)} />,
    }),
    dependencyColumn(),
    statusColumn(),
  ];

  /* Without reachability every cell would read "-", so there is no column. */
  if (showReachability) {
    columns.push(
      column.display({
        id: 'reachability',
        header: ReachabilityHeader,
        meta: { width: '100px' },
        cell: ({ row }) => <ReachabilityCell component={row.original} file={file} />,
      })
    );
  }

  return column.columns(columns);
};

/** Props for the `SbomComponentTable` component. */
interface SbomComponentTableProps {
  view: ScanDetailsView;
  /** The scan the reachability cells read. */
  file: SbomFile;
  showReachability: boolean;
  components: SbomComponent[];
  isPending: boolean;
  isEmpty: boolean;
  /** The server refused the page, and no filter needs the headings to be taken off. */
  isRefused: boolean;
  /** What an empty list with no filter says. */
  empty: Pick<
    ComponentProps<typeof SbomListState>,
    'emptyTitle' | 'emptyDescription' | 'emptyAction'
  >;
  onOpen: (component: SbomComponent) => void;
}

/**
 * The components of one page, or the skeleton and the empty state that stand in
 * for them. A press anywhere in a row, its tooltips included, opens the component.
 *
 * @param props.view - The view, which decides the columns.
 * @param props.file - The scan.
 * @param props.showReachability - Whether the scan has reachability to show.
 * @param props.components - The page.
 * @param props.isPending - Whether the page is being read.
 * @param props.isEmpty - Whether there is nothing to list and no filter to blame.
 * @param props.isRefused - Whether to say that the page could not be loaded, in place of the table.
 * @param props.empty - What that empty list says.
 * @param props.onOpen - Called with the component whose row was opened.
 */
export function SbomComponentTable({
  view,
  file,
  showReachability,
  components,
  isPending,
  isEmpty,
  isRefused,
  empty,
  onOpen,
}: Readonly<SbomComponentTableProps>) {
  const columns = useMemo(
    () =>
      view === 'insights' && showReachability
        ? insightsColumns(file)
        : completeColumns(file, showReachability),
    [view, file, showReachability]
  );

  return (
    <SbomListState
      {...empty}
      isPending={isPending}
      isEmpty={isEmpty}
      isRefused={isRefused}
      emptyDescriptionClassName="w-[600px] max-w-full text-center"
      illustration={<NoResult aria-hidden data-test-sbom-component-empty-svg />}
      skeletonColumns={columns}
    >
      <AkTable
        columns={columns}
        data={components}
        hoverable
        getRowId={(component) => component.id}
        caption={akMT('sbomModule.components')}
        wrapperClassName="bg-background"
        onRowClick={onOpen}
        data-test-sbom-component-table
      />
    </SbomListState>
  );
}
