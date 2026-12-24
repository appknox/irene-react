import { akMT } from '@irene/translations/intl';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomListState } from '@/features/sbom/components/list-state';
import { aiPurposeText, aiTypeText } from '@/features/sbom/utils/ai-labels';

import { AiTypeHeader } from './ai-type-filter';

const column = createAkTableColumns<SbomComponent>();

/** The text of a cell, cut off with the whole of it on hover. */
const Text = ({ value }: Readonly<{ value: string }>) => (
  <AkTypography noWrap title={value}>
    {value}
  </AkTypography>
);

/* irene sets no widths, so each column takes its table's default of 100px. */
const columns = column.columns([
  column.display({
    id: 'name',
    header: () => akMT('sbomModule.componentName'),
    meta: { width: '100px' },
    cell: ({ row }) => <Text value={row.original.name} />,
  }),
  column.display({
    id: 'ai-type',
    header: AiTypeHeader,
    meta: { width: '100px' },
    cell: ({ row }) => <Text value={aiTypeText(row.original)} />,
  }),
  column.display({
    id: 'purpose',
    header: () => akMT('sbomModule.purpose'),
    meta: { width: '100px' },
    cell: ({ row }) => <Text value={aiPurposeText(row.original)} />,
  }),
]);

/** Props for the `SbomAiBomTable` component. */
interface SbomAiBomTableProps {
  components: SbomComponent[];
  isPending: boolean;
  /** Nothing to list and no filter to blame. */
  isEmpty: boolean;
  onOpen: (component: SbomComponent) => void;
}

/**
 * The AI components of one page, or the skeleton and the empty state that stand
 * in for them.
 *
 * @param props.components - The page.
 * @param props.isPending - Whether the page is being read.
 * @param props.isEmpty - Whether there is nothing to list and no filter to blame.
 * @param props.onOpen - Called with the component whose row was opened.
 */
export function SbomAiBomTable({
  components,
  isPending,
  isEmpty,
  onOpen,
}: Readonly<SbomAiBomTableProps>) {
  return (
    <SbomListState
      isPending={isPending}
      isEmpty={isEmpty}
      emptyTitle={akMT('sbomModule.componentListEmptyText.title')}
      emptyTitleVariant="h6"
      emptyTextClassName="mt-5.25"
      illustration={<NoResult aria-hidden />}
      skeletonColumns={columns}
    >
      <AkTable
        columns={columns}
        data={components}
        hoverable
        getRowId={(component) => component.id}
        caption={akMT('sbomModule.aiBomComponents')}
        wrapperClassName="bg-background"
        onRowClick={onOpen}
        data-test-sbom-ai-bom-table
      />
    </SbomListState>
  );
}
