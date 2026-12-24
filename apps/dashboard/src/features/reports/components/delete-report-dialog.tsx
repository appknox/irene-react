import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  AkDrawer,
  AkDrawerBody,
  AkDrawerClose,
  AkDrawerContent,
  AkDrawerHeader,
} from '@irene/ui/ak-drawer';

import { SavedReportService, type ApiSavedReportSummary } from '@irene/api/services/saved-report';
import { unlessRateLimited } from '@irene/api/utils/errors';
import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { akNotify } from '@irene/ui/notify';

import { savedReportKeys } from '@/features/reports/queries/saved-reports';
import { getLunaErrorMessage } from '@/features/reports/utils/report-data';

interface DeleteReportDialogProps {
  report: Pick<ApiSavedReportSummary, 'id' | 'name'>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

/**
 * Asks before deleting a saved report, then deletes it, in the confirmation
 * drawer the app uses elsewhere: the question in a box, with Delete report and
 * Keep it under it.
 *
 * Luna keeps a deleted report, so the toast that confirms the delete offers to
 * undo it; Undo closes its own toast, and a refused undo (the name was reused,
 * say) says why. The dialog closes as soon as the delete lands.
 *
 * @param props.report - The report to delete.
 * @param props.open - Whether the dialog is open.
 * @param props.onOpenChange - Opens or closes it.
 * @param props.onDeleted - Runs once the report is deleted, before the lists reload.
 */
export function DeleteReportDialog(props: Readonly<DeleteReportDialogProps>) {
  const { report, open, onOpenChange, onDeleted } = props;
  const queryClient = useQueryClient();
  const reloadLists = () => queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });

  const restore = useMutation({
    mutationFn: () => SavedReportService.restoreSavedReport(report.id),
    onSuccess: async () => {
      await reloadLists();
      akNotify.success(akMT('reportModule.savedReports.restored'));
    },
    onError: unlessRateLimited((error) => {
      akNotify.error(getLunaErrorMessage(error));
    }),
  });

  const remove = useMutation({
    mutationFn: () => SavedReportService.deleteSavedReport(report.id),
    onSuccess: async () => {
      onOpenChange(false);
      onDeleted?.();
      await reloadLists();

      const toastId: string | number = akNotify.success(akMT('reportModule.savedReports.deleted'), {
        description: (
          <AkButton
            variant="text"
            noPadding
            onClick={() => {
              akNotify.dismiss(toastId);
              restore.mutate();
            }}
            data-test-saved-report-undo
          >
            {akMT('undo')}
          </AkButton>
        ),
      });
    },
    onError: unlessRateLimited((error) => {
      akNotify.error(getLunaErrorMessage(error));
    }),
  });

  return (
    <AkDrawer open={open} onOpenChange={onOpenChange}>
      <AkDrawerContent
        className="w-127.5 max-w-full"
        aria-describedby={undefined}
        data-test-delete-report
      >
        <AkDrawerHeader title={akMT('confirmation')} closeLabel={akMT('close')} />

        <AkDrawerBody className="p-6.25">
          <div className="border border-border bg-background">
            <div className="flex flex-col gap-2 px-3.75 py-3.5 text-lg leading-5.6 text-foreground">
              <p className="m-0">
                <AkMessageTranslate
                  id="reportModule.savedReports.deleteQuestion"
                  values={{ name: report.name }}
                />
              </p>

              <p className="m-0 text-foreground-muted">
                {akMT('reportModule.savedReports.deleteBody')}
              </p>
            </div>

            <div className="flex gap-2.75 border-t border-divider-strong px-5.25 py-3.5">
              <AkButton
                type="button"
                className="text-lg whitespace-nowrap"
                loading={remove.isPending}
                onClick={() => remove.mutate()}
                data-test-delete-report-confirm
              >
                {akMT('reportModule.savedReports.deleteReport')}
              </AkButton>

              <AkDrawerClose asChild>
                <AkButton
                  type="button"
                  variant="outlined"
                  color="neutral"
                  className="text-lg whitespace-nowrap"
                  disabled={remove.isPending}
                >
                  {akMT('reportModule.savedReports.keepIt')}
                </AkButton>
              </AkDrawerClose>
            </div>
          </div>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
