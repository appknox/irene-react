import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { RaspService, type ApiRaspReportRow } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import { akNotify } from '@irene/ui/notify';

import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspReportsKey } from '@/features/rasp/queries/reports';
import { raspRefusalText } from '@/features/rasp/utils/refusal';

/** How long a deleted report offers to come back, in milliseconds. */
const UNDO_MS = 6000;

/** Props for `ReportMenu`. */
interface ReportMenuProps {
  report: ApiRaspReportRow;
  onEdit?: () => void;
  onDeleted?: () => void;
}

/**
 * What a member who may write does to a report: edit, pause or resume, and
 * delete, which is asked first and can be undone.
 *
 * @param props.report - The report.
 * @param props.onEdit - Opens it for editing; without it the menu does not offer to.
 * @param props.onDeleted - Called once it is deleted.
 */
export function ReportMenu({ report, onEdit, onDeleted }: Readonly<ReportMenuProps>) {
  const organizationId = useRaspOrganizationId();
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: raspReportsKey(organizationId) });

  const onError = (error: Error) => akNotify.error(raspRefusalText(error));

  const pause = useMutation({
    mutationFn: () =>
      RaspService.actOnReport(organizationId, report.id, report.paused ? 'resume' : 'pause'),
    onSuccess: ({ report: next }) => {
      akNotify.success(
        next.paused ? akMT('rasp.reports.done.paused') : akMT('rasp.reports.done.resumed')
      );

      return refresh();
    },
    onError,
  });

  /* Pressed in a notification, when this menu may be gone with its report. */
  const restore = async () => {
    try {
      await RaspService.actOnReport(organizationId, report.id, 'restore');
      akNotify.success(akMT('rasp.reports.done.restored'));
      await refresh();
    } catch (error) {
      akNotify.error(raspRefusalText(error));
    }
  };

  const remove = useMutation({
    mutationFn: () => RaspService.deleteReport(organizationId, report.id),
    onSuccess: () => {
      setIsAsking(false);

      const id = akNotify.success(akMT('rasp.reports.done.deleted'), {
        duration: UNDO_MS,
        description: (
          <AkButton
            variant="text"
            size="sm"
            onClick={() => {
              akNotify.dismiss(id);
              void restore();
            }}
          >
            {akMT('rasp.reports.actions.undo')}
          </AkButton>
        ),
      });

      onDeleted?.();

      return queryClient.invalidateQueries({
        queryKey: [...raspReportsKey(organizationId), 'list'],
      });
    },
    onError: (error) => {
      setIsAsking(false);
      onError(error);
    },
  });

  return (
    <>
      <AkMenu>
        <AkMenuTrigger asChild>
          <AkIconButton
            aria-label={akMT('rasp.reports.actions.menu', { name: report.name })}
            data-test-rasp-report-menu
          >
            <AkIcon name="material-symbols:more-vert" />
          </AkIconButton>
        </AkMenuTrigger>

        <AkMenuContent>
          {onEdit && <AkMenuItem onSelect={onEdit}>{akMT('rasp.reports.actions.edit')}</AkMenuItem>}

          <AkMenuItem disabled={pause.isPending} onSelect={() => pause.mutate()}>
            {report.paused
              ? akMT('rasp.reports.actions.resume')
              : akMT('rasp.reports.actions.pause')}
          </AkMenuItem>

          <AkMenuItem color="primary" onSelect={() => setIsAsking(true)}>
            {akMT('rasp.reports.actions.delete')}
          </AkMenuItem>
        </AkMenuContent>
      </AkMenu>

      <AkConfirmBox
        isOpen={isAsking}
        title={akMT('rasp.reports.deleteQuestion.title', { name: report.name })}
        description={akMT('rasp.reports.deleteQuestion.text')}
        confirmText={akMT('rasp.reports.actions.delete')}
        cancelText={akMT('rasp.reports.deleteQuestion.keep')}
        isWorking={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setIsAsking(false)}
      />
    </>
  );
}
