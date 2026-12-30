import { useMemo } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import NoResult from '@irene/ui/svgs/no-result.svg?react';
import type { SbomFile } from '@irene/api/services/sbom';

import { SbomListState } from '@/features/sbom/components/list-state';
import { SbomScanStatus } from '@/features/sbom/components/scan-status';
import { isSbomFileCompleted, useSbomFile } from '@/relations/sbom';

const column = createAkTableColumns<SbomFile>();

/** The version or the version code of the uploaded file a scan ran against, blank until it is read. */
function BuildCell({
  file,
  field,
}: Readonly<{ file: SbomFile; field: 'version' | 'versionCode' }>) {
  const { build } = useSbomFile(file, { build: true });

  return <AkTypography data-test-sbom-app-scans-build={field}>{build?.[field]}</AkTypography>;
}

/** The scan's completion date, or a dash while it has none. */
function GeneratedOnCell({ file }: Readonly<{ file: SbomFile }>) {
  const completedOn = formatDateTime(file.completedAt, 'dayMonthYear');

  return <AkTypography data-test-sbom-app-scans-generated-on>{completedOn || '-'}</AkTypography>;
}

/** Props for the `SbomAppScansTable` component. */
interface SbomAppScansTableProps {
  files: SbomFile[];
  isPending: boolean;
  /** Whether the server refused the page. */
  isRefused: boolean;
  onViewReport: (file: SbomFile) => void;
  onOpenScan: (file: SbomFile) => void;
}

/**
 * An app's scans, one row each, or the loading view and the empty state that
 * stand in for them.
 *
 * A row opens the scan's details; its report button answers for itself, keeps
 * the press from reaching the row, and stays disabled until the scan has completed.
 *
 * @param props.files - The page of scans.
 * @param props.isPending - Whether the page is being read.
 * @param props.isRefused - Whether the server refused the page.
 * @param props.onViewReport - Called with the scan whose report was asked for.
 * @param props.onOpenScan - Called with the scan whose row was opened.
 */
export function SbomAppScansTable({
  files,
  isPending,
  isRefused,
  onViewReport,
  onOpenScan,
}: Readonly<SbomAppScansTableProps>) {
  /*
    A column with no width of its own is given 100px. The widths
    add up to less than the table, which shares the rest out in proportion, so
    every column needs one: a column without would take all of it.
  */
  const columns = useMemo(
    () =>
      column.columns([
        column.display({
          id: 'version',
          header: () => akMT('sbomModule.applicationVersion'),
          meta: { width: '100px' },
          cell: ({ row }) => <BuildCell file={row.original} field="version" />,
        }),

        column.display({
          id: 'version-code',
          header: () => akMT('sbomModule.versionCode'),
          meta: { width: '80px' },
          cell: ({ row }) => <BuildCell file={row.original} field="versionCode" />,
        }),

        column.display({
          id: 'generated-on',
          header: () => akMT('sbomModule.sbomGeneratedOn'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <GeneratedOnCell file={row.original} />,
        }),

        column.display({
          id: 'status',
          header: () => akMT('status'),
          meta: { width: '100px', align: 'center' },
          cell: ({ row }) => <SbomScanStatus file={row.original} />,
        }),

        column.display({
          id: 'view-report',
          header: () => akMT('sbomModule.viewReport'),
          meta: { width: '70px', align: 'center' },
          cell: ({ row }) => (
            <AkIconButton
              aria-label={akMT('sbomModule.viewReport')}
              disabled={!isSbomFileCompleted(row.original)}
              onClick={(event) => {
                event.stopPropagation();
                onViewReport(row.original);
              }}
              data-test-sbom-app-scans-view-report
            >
              <AkIcon name="material-symbols:description-outline" />
            </AkIconButton>
          ),
        }),
      ]),
    [onViewReport]
  );

  return (
    <SbomListState
      isEmpty={!isPending && files.length === 0}
      isPending={isPending}
      isRefused={isRefused}
      emptyTitle={akMT('sbomModule.appScanEmptyText.title')}
      emptyDescription={akMT('sbomModule.appScanEmptyText.description')}
      emptyDescriptionClassName="w-[600px] max-w-full text-center"
      illustration={<NoResult aria-hidden data-test-sbom-app-scans-empty-svg />}
      height="350px"
      loadingIllustrationHeight="200px"
    >
      <AkTable
        columns={columns}
        data={files}
        hoverable
        getRowId={(file) => file.id}
        caption={akMT('sbomModule.pastSbomAnalyses')}
        wrapperClassName="bg-background"
        onRowClick={onOpenScan}
        data-test-sbom-app-scans-table
      />
    </SbomListState>
  );
}
