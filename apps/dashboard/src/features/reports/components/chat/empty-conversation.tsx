import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import ReportPromptIllustration from '@irene/ui/svgs/report-prompt-illustration.svg?react';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';

/** What stands above the question box before the first message: the illustration and the question. The box and the templates under it are the page's own, so the box keeps its focus when the conversation starts. */
export function EmptyConversation() {
  const { can } = useReportingCapabilities();

  return (
    <div
      className="mt-auto flex flex-col items-center px-5 text-center sm:px-8"
      data-test-chat-empty
    >
      <ReportPromptIllustration aria-hidden className="block h-41.25 w-57.5" />

      <AkTypography
        variant="h3"
        tag="h1"
        fontWeight="bold"
        className="m-0 mt-1.5 text-4xl leading-9 text-foreground"
      >
        {akMT('reportModule.chat.empty.title')}
      </AkTypography>

      <p className="m-0 mt-1.5 max-w-130 text-lead leading-6 text-neutral-700">
        {can('visualize')
          ? akMT('reportModule.chat.empty.subtitle')
          : akMT('reportModule.chat.empty.subtitleTable')}
      </p>
    </div>
  );
}
