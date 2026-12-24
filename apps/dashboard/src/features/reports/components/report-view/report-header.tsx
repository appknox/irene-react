import { Link } from '@tanstack/react-router';
import { Fragment, type ReactNode } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { AiMark } from '@/features/reports/components/chat/ai-mark';
import { useCollapseOnScroll } from '@/features/reports/hooks/report-view/use-collapse-on-scroll';

/** How far the report is from its saved version, for the chip under the title. */
export type ReportSaveState =
  { kind: 'notSaved' } | { kind: 'saved'; when: string } | { kind: 'changed'; summary: string };

interface ReportHeaderProps {
  crumb: ReactNode;
  /** A page between Generate and this report, such as the Saved reports list it was opened from. */
  parent?: { label: string; to: '/dashboard/reports/saved' };
  title: ReactNode;
  query: ReactNode;
  saveState?: ReportSaveState;
  meta?: ReactNode;
  actions?: ReactNode;
}

/** The save state in words: not saved yet, saved and when, or the changes made since. */
function _saveStateText(state: ReportSaveState) {
  if (state.kind === 'notSaved') {
    return akMT('reportModule.view.notSavedYet');
  }

  return state.kind === 'saved'
    ? akMT('reportModule.view.savedWhen', { when: state.when })
    : akMT('reportModule.view.unsavedChanges', { summary: state.summary });
}

/**
 * Whether the report is saved, and what changed since, in a small pill: a tick
 * when it is, red when it has changes.
 */
function SaveStateChip({ state }: Readonly<{ state: ReportSaveState }>) {
  const text = _saveStateText(state);

  return (
    <span
      className={cn(
        `
          inline-flex max-w-full min-w-0 shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1
          text-md leading-4.5
        `,
        state.kind === 'changed'
          ? 'bg-danger-subtle font-semibold text-danger'
          : 'bg-neutral-100 text-foreground-muted'
      )}
      data-test-report-save-state={state.kind}
    >
      {state.kind === 'saved' ? (
        <AkIcon name="lucide:check" aria-hidden className="size-3.25 shrink-0 text-success" />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            'size-1.75 shrink-0 rounded-full border',
            state.kind === 'notSaved' ? 'border-neutral-500' : 'border-danger bg-danger'
          )}
        />
      )}

      <span className="truncate">{text}</span>
    </span>
  );
}

interface ReportDataMetaProps {
  /** When the data on screen was last updated, already formatted. */
  updatedAt: string;
}

/**
 * When the report's data was last updated, for the row under the title:
 * "Last updated 01:43".
 *
 * @param props.updatedAt - When the data on screen was last updated, formatted.
 */
export function ReportDataMeta({ updatedAt }: Readonly<ReportDataMetaProps>) {
  return (
    <span className="text-md leading-4.5 text-foreground-muted" data-test-report-updated>
      {akMT('reportModule.view.lastUpdated', { when: updatedAt })}
    </span>
  );
}

/**
 * The top of a report, in a white band across the page: the way back to
 * Generate, the title, the question it answers, whether it is saved and when
 * its data was read, and its actions on the right.
 *
 * It stays at the top as the report scrolls, folded to one line: the title,
 * whether it is saved, and the actions.
 *
 * @param props.crumb - The report's own place in the trail: "Report Generated", or a saved report's name.
 * @param props.parent - The page between Generate and the report, linked, for a saved report.
 * @param props.title - The title, with any control beside it.
 * @param props.query - The question, in the user's words.
 * @param props.saveState - Whether it is saved; left out where saved reports are off.
 * @param props.meta - When the data was last updated.
 * @param props.actions - The report's buttons.
 */
export function ReportHeader(props: Readonly<ReportHeaderProps>) {
  const { crumb, parent, title, query, saveState, meta, actions } = props;
  const [ref, isCollapsed] = useCollapseOnScroll<HTMLElement>();

  return (
    <header
      ref={ref}
      data-collapsed={isCollapsed}
      className="
        group/report-header sticky top-0 z-30 border-b border-border bg-background transition-shadow
        data-[collapsed=true]:shadow-20
      "
      data-test-report-header
    >
      <div
        className={cn(
          'mx-auto flex w-full max-w-336 flex-col px-8',
          'transition-[padding] duration-320 ease-[cubic-bezier(0.22,1,0.36,1)]',
          'motion-reduce:transition-none',
          isCollapsed ? 'py-3' : 'pt-5 pb-4'
        )}
      >
        <_Fold open={!isCollapsed}>
          <nav
            aria-label={akMT('reportModule.view.breadcrumb')}
            className="flex items-center gap-1.5 pb-2 text-md leading-4.5"
          >
            <Link
              to="/dashboard/reports/generate"
              className="shrink-0 whitespace-nowrap text-foreground-muted hover:text-foreground"
            >
              {akMT('reportModule.aiGenerateEngine')}
            </Link>

            <span aria-hidden="true" className="text-neutral-500">
              /
            </span>

            {parent && (
              <Fragment>
                <Link
                  to={parent.to}
                  className="shrink-0 whitespace-nowrap text-foreground-muted hover:text-foreground"
                  data-test-report-crumb-parent
                >
                  {parent.label}
                </Link>

                <span aria-hidden="true" className="text-neutral-500">
                  /
                </span>
              </Fragment>
            )}

            {/* A long report name is cut short here; the title below shows it in full. */}
            <span
              aria-current="page"
              title={typeof crumb === 'string' ? crumb : undefined}
              className="max-w-120 min-w-0 truncate font-semibold text-foreground"
            >
              {crumb}
            </span>
          </nav>
        </_Fold>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-[1_1_320px] items-center gap-3">
            {title}

            {/* Folded, the header keeps whether the report is saved beside its title. */}
            {isCollapsed && saveState && (
              <span className="min-w-0 shrink-0 animate-in duration-300 fade-in-0 slide-in-from-left-2">
                <SaveStateChip state={saveState} />
              </span>
            )}
          </div>

          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>

        <_Fold open={!isCollapsed}>
          <AkTypography
            className="mt-2 flex max-w-190 items-start gap-2 leading-4.75 text-neutral-700"
            data-test-report-query
          >
            <AiMark size={16} className="mt-0.5" />

            <span className="sr-only">{akMT('reportModule.view.query')}</span>

            {query}
          </AkTypography>

          {(saveState || meta) && (
            <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
              {saveState && <SaveStateChip state={saveState} />}

              {saveState && meta && (
                <span aria-hidden="true" className="text-md text-border-strong">
                  ·
                </span>
              )}

              {meta}
            </div>
          )}
        </_Fold>
      </div>
    </header>
  );
}

/**
 * A part of the header that folds away once the page scrolls: its height
 * eases to nothing and it fades, and while folded it cannot be reached.
 */
function _Fold({ open, children }: Readonly<{ open: boolean; children: ReactNode }>) {
  return (
    <div
      inert={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-320',
        'ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
