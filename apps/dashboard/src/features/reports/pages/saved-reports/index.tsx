import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

import type { ApiSavedReportSummary } from '@irene/api/services/saved-report';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { savedReportsOptions } from '@/features/reports/queries/saved-reports';

import { arrangeSavedReports, type SavedReportSort } from './arrange';
import { ListLoading, LoadFailed, NewReportButton, NoMatch, NoSavedReports } from './components/saved-reports-states';
import { SavedReportsTable } from './components/saved-reports-table';
import { SavedReportsToolbar } from './components/saved-reports-toolbar';

/** The page's heading band: where it sits in reporting, its title, how many reports there are, and New report. */
function PageHeader({ count }: Readonly<{ count: number | null }>) {
  return (
    <header className="border-b border-border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <div className="mx-auto flex w-full max-w-336 flex-col px-5 py-6 sm:px-8">
        <nav aria-label={akMT('reportModule.view.breadcrumb')} className="flex items-center gap-1.5 pb-3 text-base">
          <Link to="/dashboard/reports/generate" className="text-foreground-muted hover:text-foreground">
            {akMT('reportModule.aiGenerateEngine')}
          </Link>

          <span aria-hidden="true" className="text-neutral-500">
            /
          </span>

          <span aria-current="page" className="font-semibold text-foreground">
            {akMT('reportModule.savedReports.title')}
          </span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <AkTypography variant="h3" tag="h1" color="textPrimary" className="leading-8">
              {akMT('reportModule.savedReports.title')}
            </AkTypography>

            {count !== null && (
              <p className="
                m-0 mt-1.5 flex items-center gap-2 text-base leading-5.5 text-neutral-700
              " data-test-saved-reports-intro>
                <AkIcon name="material-symbols:auto-awesome-outline" aria-hidden className="size-4 shrink-0 text-info" />
                {akMT('reportModule.savedReports.countIntro', { count })}
              </p>
            )}
          </div>

          <NewReportButton />
        </div>
      </div>
    </header>
  );
}

interface ListProps {
  reports: ApiSavedReportSummary[];
}

/** The card with the search, the order, the table (or why it is empty) and how many reports are shown. */
function ReportList({ reports }: Readonly<ListProps>) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SavedReportSort>('updated');
  const shown = useMemo(() => arrangeSavedReports(reports, search, sort), [reports, search, sort]);
  const isSearching = search.trim() !== '';

  return (
    <section className="rounded-sm border border-border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <SavedReportsToolbar search={search} onSearchChange={setSearch} sort={sort} onSortChange={setSort} />

      {shown.length === 0 ? <NoMatch onClear={() => setSearch('')} /> : <SavedReportsTable reports={shown} />}

      <p
        aria-live="polite"
        className="m-0 border-t border-divider-strong px-5 py-3 text-base text-foreground-muted"
        data-test-saved-reports-count
      >
        {isSearching
          ? akMT('reportModule.savedReports.showingOf', { shown: shown.length, count: reports.length })
          : akMT('reportModule.savedReports.count', { count: reports.length })}
      </p>
    </section>
  );
}

/**
 * Every report the account saved, to search, sort and open, as the design
 * lays it out: a heading band, then one card with the search and the order
 * above the table and a count below it. Pinned reports stay on top.
 *
 * An account keeps at most 50 reports, so all of them load at once and the
 * search and order apply as you type, without asking Luna again.
 */
export function SavedReportsPage() {
  const reports = useQuery(savedReportsOptions());
  const items = reports.data?.items;

  return (
    <div className="flex flex-col" data-test-saved-reports-page>
      <PageHeader count={items ? items.length : null} />

      <div className="mx-auto w-full max-w-336 px-5 pt-8 pb-12 sm:px-8">
        {reports.isPending && (
          <section className="rounded-sm border border-border bg-background">
            <ListLoading />
          </section>
        )}

        {reports.isError && (
          <section className="rounded-sm border border-border bg-background">
            <LoadFailed />
          </section>
        )}

        {items && (items.length === 0 ? <NoSavedReports /> : <ReportList reports={items} />)}
      </div>
    </div>
  );
}
