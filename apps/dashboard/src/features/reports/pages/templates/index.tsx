import { getRouteApi, Link, useNavigate } from '@tanstack/react-router';
import { Fragment, useMemo } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  REPORT_TEMPLATES,
  TEMPLATE_SEARCH_MAX_LENGTH,
  type ReportTemplate,
} from '@/features/reports/pages/templates/templates';

import { ReportMessage } from '@/features/reports/components/report-view/report-message';

const templatesRoute = getRouteApi('/_authenticated/dashboard_/reports/templates');

const _column = createAkTableColumns<ReportTemplate>();

/** The templates whose title or description holds every word searched, in the active language. */
const matching = (search: string) => {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return REPORT_TEMPLATES.filter((template) => {
    const text = `${akMT(template.name)} ${akMT(template.description)}`.toLowerCase();

    return words.every((word) => text.includes(word));
  });
};

/** The page's heading band: where it sits in reporting, its title with how many templates there are, and what they are. */
function PageHeader() {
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
            {akMT('reportModule.templates.title')}
          </span>
        </nav>

        <div className="flex items-center gap-3">
          <AkTypography variant="h3" tag="h1" color="textPrimary" className="leading-8">
            {akMT('reportModule.templates.title')}
          </AkTypography>

          <span
            aria-label={akMT('reportModule.templates.count', { count: REPORT_TEMPLATES.length })}
            className="
              inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-neutral-100 px-2.5
              text-base leading-5 font-semibold text-neutral-700
            "
          >
            {REPORT_TEMPLATES.length}
          </span>
        </div>

        <p className="m-0 mt-1.5 text-base leading-5.5 text-neutral-700">
          {akMT('reportModule.templates.intro')}
        </p>
      </div>
    </header>
  );
}

/** The table's two columns: the template's icon and name, and what it gives with Generate report on hover or focus. */
const _templateColumns = (onGenerate: (template: ReportTemplate) => void) => [
  _column.display({
    id: 'name',
    header: () => akMT('reportModule.templates.name'),
    cell: ({ row }) => {
      const name = akMT(row.original.name);

      return (
        <div className="flex min-w-0 items-center gap-3" data-test-template-row={row.original.id}>
          <span
            aria-hidden="true"
            className="
              flex size-9 shrink-0 items-center justify-center rounded-lg border border-border
              bg-background text-neutral-700
            "
          >
            <AkIcon
              name={row.original.kind === 'chart' ? 'lucide:chart-column' : 'lucide:table-2'}
              className="size-4.5"
            />
          </span>

          <span title={name} className="min-w-0 truncate font-semibold text-foreground">
            {name}
          </span>
        </div>
      );
    },
    meta: { width: '36%' },
  }),
  _column.display({
    id: 'whatYouGet',
    header: () => akMT('reportModule.templates.whatYouGet'),
    cell: ({ row }) => {
      const description = akMT(row.original.description);

      return (
        <Fragment>
          <span className="block truncate" title={description}>
            {description}
          </span>

          <AkButton
            size="sm"
            aria-label={akMT('reportModule.templates.generateFor', {
              name: akMT(row.original.name),
            })}
            className="
              absolute top-1/2 right-4 -translate-y-1/2 whitespace-nowrap opacity-0
              transition-opacity
              [tr:focus-within_&]:opacity-100
              [tr:hover_&]:opacity-100
            "
            onClick={() => onGenerate(row.original)}
            data-test-template-generate
          >
            {akMT('reportModule.templates.generate')}
          </AkButton>
        </Fragment>
      );
    },
    meta: {
      width: '64%',
      cellClassName: `
        relative text-neutral-700
        [tr:focus-within_&]:pr-44
        [tr:hover_&]:pr-44
      `,
    },
  }),
];

/**
 * Every predefined template, to search and run: a heading band, then one card
 * with the search above the table and a count below it. Each row shows what
 * the report gives; Generate report starts a new chat that asks the template's
 * question, which stays in the frontend and is never shown. The words searched
 * live in the address, so a narrowed list survives a reload.
 */
export function TemplatesPage() {
  const navigate = useNavigate();
  const { search = '' } = templatesRoute.useSearch();
  const shown = useMemo(() => matching(search), [search]);

  const setSearch = (next: string) =>
    void navigate({
      to: '/dashboard/reports/templates',
      search: { search: next || undefined },
      replace: true,
    });

  const columns = useMemo(
    () =>
      _templateColumns(
        (template) =>
          void navigate({ to: '/dashboard/reports/generate', search: { template: template.id } })
      ),
    [navigate]
  );

  return (
    <div className="flex flex-col" data-test-templates-page>
      <PageHeader />

      <div className="mx-auto w-full max-w-336 px-5 pt-8 pb-12 sm:px-8">
        <section className="rounded-sm border border-border bg-background shadow-20">
          <div className="flex flex-wrap items-center gap-2.5 p-4">
            <AkInput
              type="search"
              value={search}
              maxLength={TEMPLATE_SEARCH_MAX_LENGTH}
              placeholder={akMT('reportModule.templates.search')}
              aria-label={akMT('reportModule.templates.search')}
              wrapperClassName="max-w-105 min-w-55 flex-1"
              fieldClassName="
                h-10 border-border bg-background shadow-none
                focus-within:border-neutral-600 focus-within:ring-0
              "
              className="
                pl-2.5 text-foreground
                placeholder:text-foreground-muted
                [&::-webkit-search-cancel-button]:appearance-none
              "
              leftAdornment={
                <AkIcon name="lucide:search" aria-hidden className="size-4 text-foreground-muted" />
              }
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => event.key === 'Escape' && setSearch('')}
              data-test-templates-search
            />
          </div>

          {shown.length === 0 ? (
            <ReportMessage
              kind="noResults"
              size="inline"
              className="border-t border-divider-strong py-12"
              title={akMT('reportModule.templates.noMatch')}
              body={akMT('reportModule.templates.noMatchHint')}
              testId="data-test-templates-no-match"
            >
              <AkButton variant="outlined" color="neutral" size="sm" onClick={() => setSearch('')}>
                {akMT('reportModule.templates.clearSearch')}
              </AkButton>
            </ReportMessage>
          ) : (
            <AkTable
              columns={columns}
              data={shown}
              getRowId={(template) => template.id}
              caption={akMT('reportModule.templates.title')}
              variant="borderless"
              headerColor="transparent"
              className="
                min-w-160 text-base
                [&_tbody_td]:px-5 [&_tbody_td]:py-4
                [&_tbody_tr]:border-t [&_tbody_tr]:border-divider-strong
                [&_tbody_tr:hover]:bg-neutral-100/60
                [&_thead_th]:bg-background-subtle [&_thead_th]:px-5 [&_thead_th]:py-3.5
                [&_thead_th]:font-semibold [&_thead_th]:text-foreground
              "
            />
          )}

          <p
            aria-live="polite"
            className="m-0 border-t border-divider-strong px-5 py-3 text-base text-foreground-muted"
            data-test-templates-count
          >
            {akMT('reportModule.templates.showing', {
              shown: shown.length,
              total: REPORT_TEMPLATES.length,
            })}
          </p>
        </section>
      </div>
    </div>
  );
}
