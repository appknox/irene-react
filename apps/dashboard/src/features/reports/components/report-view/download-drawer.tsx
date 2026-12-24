import { useMutation } from '@tanstack/react-query';
import { useId, useState, type ComponentType, type SVGProps } from 'react';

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
import { AkRadio, AkRadioGroup } from '@irene/ui/ak-radio';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';
import CsvIcon from '@irene/ui/svgs/csv-icon.svg?react';
import XlsxIcon from '@irene/ui/svgs/xlsx-icon.svg?react';

import { getLunaErrorMessage } from '@/features/reports/utils/report-data';
import { startDownload } from '@/utils/start-download';
import { isWebUrl } from '@/utils/web-url';

/** The file formats Luna can make. */
export type ReportFileType = 'csv' | 'xlsx';

/** A row in the drawer. */
interface FormatRow {
  type: ReportFileType;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  description: string;
}

/* The order the design lists them in. */
const _formatRows: FormatRow[] = [
  { type: 'xlsx', Icon: XlsxIcon, description: akMT('reportModule.view.xlsxDescription') },
  { type: 'csv', Icon: CsvIcon, description: akMT('reportModule.view.csvDescription') },
];

interface DownloadDrawerProps {
  defaultType: ReportFileType | null;
  disabled: boolean;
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
 * it is a web address.
 *
 * @param props.defaultType - The format picked first: the one the question asked for, if any.
 * @param props.disabled - Whether there is nothing to download.
 * @param props.defaultOpen - Opens the drawer on mount, for a download the reader asked for in words.
 * @param props.open - Controls the drawer from outside, which then has no trigger of its own.
 * @param props.onOpenChange - Receives the drawer being opened or closed when it is controlled.
 * @param props.getUrl - Asks Luna for the link in a format.
 */
export function DownloadDrawer({
  defaultType,
  disabled,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  getUrl,
}: Readonly<DownloadDrawerProps>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const [type, setType] = useState<ReportFileType>(defaultType ?? 'xlsx');
  const radioId = useId();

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

          <AkRadioGroup
            value={type}
            onValueChange={(value) => {
              const picked = _formatRows.find((row) => row.type === value);

              if (picked) {
                setType(picked.type);
              }
            }}
            aria-label={akMT('downloadReport')}
            className="flex-col flex-nowrap items-stretch gap-0 border-t border-border"
          >
            {_formatRows.map(({ type: option, Icon, description }) => (
              <label
                key={option}
                htmlFor={`${radioId}-${option}`}
                className="
                  flex cursor-pointer items-center gap-4 border-b border-border px-5 py-3
                  transition-colors
                  hover:bg-hover-light
                  has-focus-visible:bg-hover-light
                  has-data-[state=checked]:bg-hover-light
                "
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

                <AkRadio
                  id={`${radioId}-${option}`}
                  value={option}
                  color="success"
                  className="size-5 text-foreground-muted [&>span]:size-2.5"
                  data-test-report-download-format={option}
                />
              </label>
            ))}
          </AkRadioGroup>
        </AkDrawerBody>

        <AkDrawerFooter className="justify-end">
          <AkButton variant="outlined" color="neutral" onClick={() => setOpen(false)}>
            {akMT('cancel')}
          </AkButton>

          <AkButton
            loading={download.isPending}
            onClick={() => download.mutate(type)}
            data-test-report-download-confirm
          >
            {akMT('download')}
          </AkButton>
        </AkDrawerFooter>
      </AkDrawerContent>
    </AkDrawer>
  );
}
