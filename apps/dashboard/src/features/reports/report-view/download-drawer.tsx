import { useMutation } from '@tanstack/react-query';
import { useState, type ComponentType, type SVGProps } from 'react';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerContent,
  AkDrawerFooter,
  AkDrawerHeader,
  AkDrawerTrigger,
} from '@irene/ui/ak-drawer';

import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import { akNotify } from '@irene/ui/notify';
import CsvIcon from '@irene/ui/svgs/csv-icon.svg?react';
import PdfIcon from '@irene/ui/svgs/pdf-report.svg?react';
import XlsxIcon from '@irene/ui/svgs/xlsx-icon.svg?react';

import { getLunaErrorMessage } from '@/features/reports/utils';
import { startDownload } from '@/utils/start-download';
import { isWebUrl } from '@/utils/web-url';

/** The file formats Luna can make. */
export type ReportFileType = 'csv' | 'xlsx';

/** What can be picked in the drawer: a format Luna makes, or the PDF, which it cannot make yet. */
type DrawerFormat = ReportFileType | 'pdf';

/** A row in the drawer. */
interface FormatRow {
  type: DrawerFormat;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  description: string;
}

/* The order the design lists them in: the document first, then the data files. */
const _formatRows = (hasChart: boolean): FormatRow[] => [
  {
    type: 'pdf',
    Icon: PdfIcon,
    /* The PDF holds the table and the chart when the report draws one, and the table alone when it does not. */
    description: hasChart
      ? akMT('reportModule.view.pdfChartDescription')
      : akMT('reportModule.view.pdfTableDescription'),
  },
  { type: 'xlsx', Icon: XlsxIcon, description: akMT('reportModule.view.xlsxDescription') },
  { type: 'csv', Icon: CsvIcon, description: akMT('reportModule.view.csvDescription') },
];

/**
 * The radio at the end of a row, drawn the way the product's radios are: an
 * empty ring, and a green ring with a dot once picked.
 */
function _RadioMark({ checked }: Readonly<{ checked: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
        checked ? 'border-success' : 'border-foreground-muted'
      )}
    >
      {checked && <span className="size-2.5 rounded-full bg-success" />}
    </span>
  );
}

interface DownloadDrawerProps {
  defaultType: ReportFileType | null;
  disabled: boolean;
  /** Whether the report draws a chart, which decides what its PDF holds. */
  hasChart?: boolean;
  defaultOpen?: boolean;
  /** Controls the drawer from outside, for a caller with its own trigger such as a menu item; the drawer then has none. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  getUrl: (type: ReportFileType) => Promise<string>;
}

/**
 * Downloads the report as a file in the columns and with the filters shown.
 *
 * Luna answers with a short-lived signed link, which is downloaded in place (the
 * page never navigates, so the unsaved-changes guard stays quiet) and only when
 * it is a web address. The PDF can be picked, to see what it will hold, but
 * Download stays off for it, saying it is coming soon, until Luna can make one.
 *
 * @param props.defaultType - The format picked first: the one the question asked for, if any.
 * @param props.disabled - Whether there is nothing to download.
 * @param props.hasChart - Whether the report draws a chart, so its PDF would hold the chart rather than the table.
 * @param props.defaultOpen - Opens the drawer on mount, for a download the reader asked for in words.
 * @param props.open - Controls the drawer from outside, which then has no trigger of its own.
 * @param props.onOpenChange - Receives the drawer being opened or closed when it is controlled.
 * @param props.getUrl - Asks Luna for the link in a format.
 */
export function DownloadDrawer({
  defaultType,
  disabled,
  hasChart = false,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  getUrl,
}: Readonly<DownloadDrawerProps>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const [type, setType] = useState<DrawerFormat>(defaultType ?? 'xlsx');
  const isPdf = type === 'pdf';

  const download = useMutation({
    mutationFn: (fileType: ReportFileType) => getUrl(fileType),
    onSuccess: (url) => {
      setOpen(false);

      if (!isWebUrl(url)) {
        akNotify.error(akMT('somethingWentWrong'));

        return;
      }

      startDownload(url);
      akNotify.success(akMT('reportModule.savedReports.downloadStarted'));
    },
    onError: unlessRateLimited((error) => {
      akNotify.error(getLunaErrorMessage(error));
    }),
  });

  return (
    <AkDrawer open={open} onOpenChange={setOpen}>
      {controlledOpen === undefined && (
        <AkDrawerTrigger asChild>
          <AkButton
            disabled={disabled}
            loading={download.isPending}
            leftIcon={<AkIcon name="material-symbols:download" />}
            data-test-report-download
          >
            {akMT('downloadReport')}
          </AkButton>
        </AkDrawerTrigger>
      )}

      <AkDrawerContent className="w-110 max-w-full" aria-describedby={undefined}>
        <AkDrawerHeader title={akMT('downloadReport')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter className="flex flex-col">
          <AkTypography variant="subtitle2" className="px-5 py-3.5">
            {akMT('reportModule.aiReportDownloadHeaderText')}
          </AkTypography>

          <div
            role="radiogroup"
            aria-label={akMT('downloadReport')}
            className="flex flex-col border-t border-border"
          >
            {_formatRows(hasChart).map(({ type: option, Icon, description }) => {
              const isChecked = type === option;

              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isChecked}
                  onClick={() => setType(option)}
                  className={cn(
                    'flex items-center gap-4 border-b border-border px-5 py-3 text-left',
                    `
                      transition-colors outline-none
                      hover:bg-hover-light
                      focus-visible:bg-hover-light
                    `,
                    isChecked && 'bg-hover-light'
                  )}
                  data-test-report-download-format={option}
                >
                  <Icon className="h-11 w-9.25 shrink-0" />

                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <AkTypography tag="span" variant="subtitle1">
                      {akMT('reportModule.aiReportDownload', { reportType: option })}
                    </AkTypography>

                    <AkTypography
                      tag="span"
                      color="textSecondary"
                      data-test-report-download-format-description
                    >
                      {description}
                    </AkTypography>
                  </span>

                  <_RadioMark checked={isChecked} />
                </button>
              );
            })}
          </div>
        </AkDrawerBody>

        <AkDrawerFooter className="justify-end">
          <AkButton variant="outlined" color="neutral" onClick={() => setOpen(false)}>
            {akMT('cancel')}
          </AkButton>

          {/* A disabled button takes no pointer, so the wrapper is what shows the coming-soon note on hover. */}
          <AkTooltip title={akMT('reportModule.view.pdfComingSoon')} disabled={!isPdf} arrow>
            <span className={cn('inline-flex', isPdf && 'cursor-not-allowed')} tabIndex={isPdf ? 0 : undefined}>
              <AkButton
                disabled={isPdf}
                loading={download.isPending}
                onClick={() => type !== 'pdf' && download.mutate(type)}
                data-test-report-download-confirm
              >
                {akMT('download')}
              </AkButton>
            </span>
          </AkTooltip>
        </AkDrawerFooter>
      </AkDrawerContent>
    </AkDrawer>
  );
}
