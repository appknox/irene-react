import { useEffect, useState, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkChip } from '@irene/ui/ak-chip';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiTurnAction } from '@irene/api/services/conversation';
import type { IconName } from '@irene/ui/icons/sets';

import { DownloadDrawer } from '@/features/reports/components/report-view/download-drawer';
import { SaveReportDrawer } from '@/features/reports/components/report-view/save-report-drawer';
import { useReportActions } from '@/features/reports/hooks/chat/use-report-actions';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { takeTurnLive } from '@/features/reports/utils/chat/live-turns';

interface ActionCardProps {
  turnId: number;
  action: ApiTurnAction;
  live: boolean;
  /** The turn whose report the action applies to, and its query. */
  report: { id: number; query: string } | undefined;
}

/** The frame every action sits in: an icon, what it is for, and its control. */
function ActionFrame({
  icon,
  title,
  body,
  children,
}: Readonly<{ icon: IconName; title: string; body: string; children?: ReactNode }>) {
  return (
    <section
      aria-label={title}
      className="
        flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background p-4
      "
      data-test-action-card
    >
      <span
        className="
          flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary
        "
      >
        <AkIcon name={icon} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col">
        <AkTypography fontWeight="medium">{title}</AkTypography>

        <AkTypography variant="body2" color="textSecondary">
          {body}
        </AkTypography>
      </div>

      {children}
    </section>
  );
}

/**
 * A feature that is not built yet, marked as such, so the conversation can
 * already ask for it.
 *
 * @param props.title - What was asked for.
 * @param props.detail - The particulars of the request, such as how often.
 */
function ComingSoon({
  icon,
  title,
  detail,
}: Readonly<{ icon: IconName; title: string; detail: string }>) {
  return (
    <ActionFrame icon={icon} title={title} body={detail}>
      <AkChip
        label={akMT('reportModule.chat.action.comingSoon')}
        variant="semi-filled"
        color="info"
        size="small"
      />
    </ActionFrame>
  );
}

/** Save and download: the report view's own drawers, opened on the report the action names. */
function ReportAction({
  turnId,
  action,
  live,
  report,
}: Readonly<ActionCardProps & { report: { id: number; query: string } }>) {
  const { can } = useReportingCapabilities();
  const actions = useReportActions(report.id, report.query);
  /* The drawer opens once, for a turn watched finishing; reopening the conversation leaves it shut. */
  const [openedOnMount] = useState(live);
  const [isSaving, setIsSaving] = useState(openedOnMount && action.name === 'save');

  useEffect(() => {
    takeTurnLive(turnId);
  }, [turnId]);

  if (action.name === 'download') {
    return (
      <ActionFrame
        icon="material-symbols:download"
        title={akMT('reportModule.chat.action.downloadTitle')}
        body={akMT('reportModule.chat.action.downloadBody')}
      >
        <DownloadDrawer
          defaultType={action.report_type ?? null}
          defaultOpen={openedOnMount}
          disabled={!actions.preview.data || actions.preview.data.pagination.count === 0}
          getUrl={actions.getDownloadUrl}
        />
      </ActionFrame>
    );
  }

  /* A save asked for where the mode cannot save is left out: Basic does not offer saving at all. */
  if (!can('save')) {
    return null;
  }

  return (
    <ActionFrame
      icon="material-symbols:bookmark"
      title={akMT('reportModule.chat.action.saveTitle')}
      body={akMT('reportModule.chat.action.saveBody')}
    >
      <AkButton
        disabled={!actions.preview.data}
        onClick={() => setIsSaving(true)}
        data-test-save-report
      >
        {akMT('reportModule.savedReports.saveReport')}
      </AkButton>

      <SaveReportDrawer
        open={isSaving}
        onOpenChange={setIsSaving}
        title={akMT('reportModule.savedReports.saveReport')}
        submitLabel={akMT('reportModule.savedReports.saveReport')}
        defaultName={actions.defaultName}
        save={actions.save}
        onSaved={actions.onSaved}
      />
    </ActionFrame>
  );
}

/**
 * What Luna was asked to do with the report on screen. Save and download open
 * the report view's own drawers on that report (opened for the reader when the
 * turn was just watched finishing). Emailing it on a schedule and adding it to a
 * dashboard are not built on this branch, so they show a marked placeholder.
 *
 * @param props.turnId - The turn that carries the action.
 * @param props.action - What was asked.
 * @param props.live - Whether the turn was sent from this page, so its form opens by itself.
 * @param props.report - The latest report in the conversation, which the action applies to.
 */
export function ActionCard({ turnId, action, live, report }: Readonly<ActionCardProps>) {
  if (action.name === 'schedule_email') {
    return (
      <ComingSoon
        icon="material-symbols:schedule-send"
        title={akMT('reportModule.chat.action.scheduleTitle')}
        detail={akMT('reportModule.chat.action.scheduleBody', { count: action.every_days ?? 0 })}
      />
    );
  }

  if (action.name === 'add_to_dashboard') {
    return (
      <ComingSoon
        icon="material-symbols:bar-chart"
        title={akMT('reportModule.chat.action.dashboardTitle')}
        detail={akMT('reportModule.chat.action.dashboardBody')}
      />
    );
  }

  if (!report) {
    return (
      <ActionFrame
        icon="material-symbols:error"
        title={akMT('reportModule.chat.action.noReportTitle')}
        body={akMT('reportModule.chat.action.noReportBody')}
      />
    );
  }

  return <ReportAction turnId={turnId} action={action} live={live} report={report} />;
}
