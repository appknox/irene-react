import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { SavedReportService, type ApiSavedReportSummary } from '@irene/api/services/saved-report';
import { unlessRateLimited } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import { akNotify } from '@irene/ui/notify';

import { DeleteReportDialog } from '@/features/reports/components/delete-report-dialog';
import { savedReportKeys } from '@/features/reports/queries/saved-reports';
import { getLunaErrorMessage } from '@/features/reports/utils';

/** The menu's rows: a little roomier than the default, with a gap the icons line up in. */
const ITEM_CLASS = 'gap-2.5 px-4 py-2';

interface SavedReportActionsProps {
  report: ApiSavedReportSummary;
  /** Turns the report's name into a field in its row. */
  onRename: () => void;
}

/**
 * The ⋯ menu of one saved report in the list: rename it in place, pin or
 * unpin it, or delete it after asking.
 *
 * Focus goes back to the trigger after a pin, and stays with the field or the
 * dialog that Rename and Delete open.
 *
 * @param props.report - The report.
 * @param props.onRename - Opens the name field in the report's row.
 */
export function SavedReportActions({ report, onRename }: Readonly<SavedReportActionsProps>) {
  const queryClient = useQueryClient();
  const [isDeleting, setIsDeleting] = useState(false);
  const opensSomething = useRef(false);

  const pin = useMutation({
    mutationFn: () => SavedReportService.updateSavedReport(report.id, { pinned: !report.pinned }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(savedReportKeys.detail(report.id), updated);
      await queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });
    },
    onError: unlessRateLimited((error) => {
      akNotify.error(getLunaErrorMessage(error));
    }),
  });

  const thenOpen = (open: () => void) => () => {
    opensSomething.current = true;
    open();
  };

  return (
    <>
      <AkMenu
        onOpenChange={(open) => {
          if (open) {
            opensSomething.current = false;
          }
        }}
      >
        <AkMenuTrigger asChild>
          <button
            type="button"
            aria-label={akMT('reportModule.savedReports.moreFor', { name: report.name })}
            className="
              inline-flex size-8 cursor-pointer items-center justify-center rounded-sm
              text-neutral-700 outline-none
              hover:bg-neutral-200
              focus-visible:ring-2 focus-visible:ring-primary
              data-[state=open]:bg-neutral-200
            "
            data-test-saved-reports-actions
          >
            <AkIcon name="lucide:ellipsis" aria-hidden className="size-4.5" />
          </button>
        </AkMenuTrigger>

        <AkMenuContent
          align="end"
          onCloseAutoFocus={(event) => opensSomething.current && event.preventDefault()}
        >
          <AkMenuItem
            className={ITEM_CLASS}
            onSelect={thenOpen(onRename)}
            data-test-saved-reports-rename-item
          >
            <AkIcon name="lucide:pencil" aria-hidden className="size-3.75" />
            {akMT('reportModule.savedReports.renameShort')}
          </AkMenuItem>

          <AkMenuItem
            className={ITEM_CLASS}
            onSelect={() => pin.mutate()}
            data-test-saved-reports-pin-item
          >
            <AkIcon
              name={report.pinned ? 'lucide:pin-off' : 'lucide:pin'}
              aria-hidden
              className="size-3.75"
            />
            {report.pinned
              ? akMT('reportModule.savedReports.unpin')
              : akMT('reportModule.savedReports.pin')}
          </AkMenuItem>

          <AkMenuItem
            className={`${ITEM_CLASS} text-danger focus:bg-danger-surface`}
            onSelect={thenOpen(() => setIsDeleting(true))}
            data-test-saved-reports-delete-item
          >
            <AkIcon name="lucide:trash-2" aria-hidden className="size-3.75" />
            {akMT('delete')}
          </AkMenuItem>
        </AkMenuContent>
      </AkMenu>

      <DeleteReportDialog report={report} open={isDeleting} onOpenChange={setIsDeleting} />
    </>
  );
}
