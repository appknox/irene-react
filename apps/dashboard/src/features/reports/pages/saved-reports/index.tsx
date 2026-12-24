import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiSavedReportSummary } from '@irene/api/services/saved-report';

import { RequireCapability } from '@/features/reports/components/require-capability';
import { savedReportsOptions } from '@/features/reports/queries/saved-reports';

import {
  ListLoading,
  LoadFailed,
  NewReportButton,
  NoMatch,
  NoSavedReports,
} from './components/saved-reports-states';

import { arrangeSavedReports } from './arrange';
import { SavedReportsTable } from './components/saved-reports-table';
import { SavedReportsToolbar } from './components/saved-reports-toolbar';

const savedReportsRoute = getRouteApi('/_authenticated/dashboard_/reports/saved/');

/** The page's heading band: where it sits in reporting, its title, how many reports there are, and New report. */
function PageHeader({ count }: Readonly<{ count: number | null }>) {
  return (
    <header className="border-b border-border bg-background shadow-20">
      <div className="mx-auto flex w-full max-w-336 flex-col px-5 py-6 sm:px-8">
        <nav
          aria-label={akMT('reportModule.view.breadcrumb')}
          className="flex items-center gap-1.5 pb-3 text-base"
        >
          <Link
            to="/dashboard/reports/generate"
            className="text-foreground-muted hover:text-foreground"
          >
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
            <div className="flex items-center gap-3">
              <AkTypography variant="h3" tag="h1" color="textPrimary" className="leading-8">
                {akMT('reportModule.savedReports.title')}
              </AkTypography>

              {count !== null && (
                <span
                  aria-label={akMT('reportModule.savedReports.countLabel', { count })}
                  className="
                    inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-neutral-100
                    px-2.5 text-base leading-5 font-semibold text-neutral-700
                  "
                  data-test-saved-reports-badge
                >
                  {count}
                </span>
              )}
            </div>

            <p
              className="m-0 mt-1.5 text-base leading-5.5 text-neutral-700"
              data-test-saved-reports-intro
            >
              {akMT('reportModule.savedReports.intro')}
            </p>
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

/**
 * The card with the search, the order, the table (or why it is empty) and how many reports are
 * shown. The search and the order are the route's search params, replaced as they change so
 * typing does not fill the history.
 */
function ReportList({ reports }: Readonly<ListProps>) {
  const { search, sort } = savedReportsRoute.useSearch();
  const navigate = savedReportsRoute.useNavigate();

  const setSearch = (next: string) =>
    navigate({ search: (current) => ({ ...current, search: next }), replace: true });

  const shown = useMemo(() => arrangeSavedReports(reports, search, sort), [reports, search, sort]);
  const isSearching = search.trim() !== '';

  return (
    <section className="rounded-sm border border-border bg-background shadow-20">
      <SavedReportsToolbar
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={(next) =>
          void navigate({ search: (current) => ({ ...current, sort: next }), replace: true })
        }
      />

      {shown.length === 0 ? (
        <NoMatch onClear={() => void setSearch('')} />
      ) : (
        <SavedReportsTable reports={shown} />
      )}

      <p
        aria-live="polite"
        className="m-0 border-t border-divider-strong px-5 py-3 text-base text-foreground-muted"
        data-test-saved-reports-count
      >
        {isSearching
          ? akMT('reportModule.savedReports.showingOf', {
              shown: shown.length,
              count: reports.length,
            })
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
 * search and order apply as you type, without asking Luna again. An
 * organization whose mode cannot save is sent to Generate Report.
 */
export function SavedReportsPage() {
  return (
    <RequireCapability capability="save">
      <SavedReportsContent />
    </RequireCapability>
  );
}

/** The list itself, read once the account is known to be able to save. */
function SavedReportsContent() {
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
