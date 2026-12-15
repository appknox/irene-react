import { Link, useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { ReportMessage } from '@/features/reports/report-view/report-message';

import { REPORT_TEMPLATES, type ReportTemplate } from './templates';

/** How long a search may be; nothing longer is worth matching. */
const SEARCH_MAX_LENGTH = 200;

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
    <header className="border-b border-border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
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

/** One template's row: its icon and title, what it gives, and Generate report on hover or focus. */
function TemplateRow({
  template,
  onGenerate,
}: Readonly<{ template: ReportTemplate; onGenerate: () => void }>) {
  const name = akMT(template.name);
  const description = akMT(template.description);

  return (
    <tr
      className="group/row border-t border-divider-strong hover:bg-neutral-100/60"
      data-test-template-row={template.id}
    >
      <td className="px-5 py-4 align-middle text-base">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="
              flex size-9 shrink-0 items-center justify-center rounded-lg border border-border
              bg-background text-neutral-700
            "
          >
            <AkIcon
              name={template.kind === 'chart' ? 'lucide:chart-column' : 'lucide:table-2'}
              className="size-4.5"
            />
          </span>

          <span title={name} className="min-w-0 truncate font-semibold text-foreground">
            {name}
          </span>
        </div>
      </td>

      <td
        className="
          relative px-5 py-4 align-middle text-base text-neutral-700
          group-focus-within/row:pr-44
          group-hover/row:pr-44
        "
      >
        <span className="block truncate" title={description}>
          {description}
        </span>

        <AkButton
          size="sm"
          aria-label={akMT('reportModule.templates.generateFor', { name })}
          className="
            absolute top-1/2 right-4 -translate-y-1/2 whitespace-nowrap opacity-0 transition-opacity
            group-hover/row:opacity-100
            group-focus-within/row:opacity-100
          "
          onClick={onGenerate}
          data-test-template-generate
        >
          {akMT('reportModule.templates.generate')}
        </AkButton>
      </td>
    </tr>
  );
}

/**
 * Every predefined template, to search and run: a heading band, then one card
 * with the search above the table and a count below it. Each row shows what
 * the report gives; Generate report starts a new chat that asks the template's
 * question, which stays in the frontend and is never shown.
 */
export function TemplatesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const shown = useMemo(() => matching(search), [search]);

  const generate = (template: ReportTemplate) =>
    void navigate({ to: '/dashboard/reports/generate', search: { template: template.id } });

  return (
    <div className="flex flex-col" data-test-templates-page>
      <PageHeader />

      <div className="mx-auto w-full max-w-336 px-5 pt-8 pb-12 sm:px-8">
        <section
          className="
            rounded-sm border border-border bg-background shadow-[0_1px_2px_rgba(0,0,0,0.04)]
          "
        >
          <div className="flex flex-wrap items-center gap-2.5 p-4">
            <label
              className="
                flex h-10 max-w-105 min-w-55 flex-1 cursor-text items-center gap-2.5 rounded-sm
                border border-border bg-background px-3 transition-colors
                focus-within:border-neutral-600
              "
            >
              <AkIcon
                name="lucide:search"
                aria-hidden
                className="size-4 shrink-0 text-foreground-muted"
              />

              <input
                type="search"
                value={search}
                maxLength={SEARCH_MAX_LENGTH}
                placeholder={akMT('reportModule.templates.search')}
                aria-label={akMT('reportModule.templates.search')}
                className="
                  min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-foreground outline-none
                  placeholder:text-foreground-muted
                  [&::-webkit-search-cancel-button]:appearance-none
                "
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => event.key === 'Escape' && setSearch('')}
                data-test-templates-search
              />
            </label>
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-160 table-fixed border-collapse">
                <thead>
                  <tr className="bg-background-subtle">
                    <th
                      scope="col"
                      className="
                        w-[36%] px-5 py-3.5 text-left text-base font-semibold text-foreground
                      "
                    >
                      {akMT('reportModule.templates.name')}
                    </th>

                    <th
                      scope="col"
                      className="
                        w-[64%] px-5 py-3.5 text-left text-base font-semibold text-foreground
                      "
                    >
                      {akMT('reportModule.templates.whatYouGet')}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {shown.map((template) => (
                    <TemplateRow
                      key={template.id}
                      template={template}
                      onGenerate={() => generate(template)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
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
