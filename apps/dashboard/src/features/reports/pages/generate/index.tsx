import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';

import { organizationAiSettingsOptions } from '@/features/reports/queries/report-requests';
import { useOrganization } from '@/hooks/use-organization';

import { ExamplePrompts } from './components/example-prompts';
import { PromptForm } from './components/prompt-form';
import { TurnOnSettings } from './components/turn-on-settings';
import { PROMPT_MAX_LENGTH } from './prompts';
import { useGenerateReport } from './use-generate-report';

/**
 * Where a report starts: a question in plain words, or an example to start
 * from. The report opens once Luna has generated it.
 *
 * The organization's own AI settings are read first, as irene reads them: with
 * AI reporting off there (or unreadable), the page says how to switch it on.
 * The heading sits in a white band across the page; the form and the examples
 * share one centred column below it.
 */
export function GeneratePage() {
  const organization = useOrganization();
  const settings = useQuery(organizationAiSettingsOptions(organization.selectedId()));
  const [query, setQuery] = useState('');
  const { generate, cancel, isGenerating } = useGenerateReport();

  return (
    <div className="flex flex-col" data-test-generate-page>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-240 flex-col gap-1 px-6 py-5">
          <AkTypography variant="h3" tag="h1" color="textPrimary" className="leading-8">
            {akMT('reportModule.describeTheReport')}
          </AkTypography>

          <AkTypography className="max-w-160 leading-5.5 text-neutral-700">
            {akMT('reportModule.generate.intro')}
          </AkTypography>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-240 flex-col gap-8 px-6 py-8">
        {settings.isPending ? (
          <div className="flex flex-col gap-4" data-test-generate-loading>
            <AkSkeleton height="180px" />

            <AkSkeleton height="240px" />
          </div>
        ) : !settings.data?.reporting ? (
          <TurnOnSettings isOwner={organization.isOwner()} />
        ) : (
          <Fragment>
            <PromptForm
              value={query}
              onChange={setQuery}
              onGenerate={() => generate(query)}
              onCancel={cancel}
              isGenerating={isGenerating}
            />

            <ExamplePrompts
              disabled={isGenerating}
              onPaste={(prompt) => setQuery(prompt.slice(0, PROMPT_MAX_LENGTH))}
              onGenerate={(prompt) => {
                setQuery(prompt);
                generate(prompt);
              }}
            />
          </Fragment>
        )}
      </div>
    </div>
  );
}
