import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';

import { RaspAssistantConversation } from './components/conversation';

/** The mark beside the title: the assistant is the console's AI feature, in irene's AI colour. */
function AssistantChip() {
  return (
    <span
      className="
        inline-flex items-center gap-1 rounded-sm border border-ai bg-ai px-1.5 py-1
        whitespace-nowrap text-ai-foreground
      "
      data-test-rasp-assistant-chip
    >
      <AkIcon name="material-symbols:auto-awesome" className="size-4" />

      <AkTypography tag="span" variant="body2" color="inherit">
        {akMT('rasp.assistant.chip')}
      </AkTypography>
    </span>
  );
}

/**
 * The assistant: aggregate questions over accepted detection reports and
 * imported evaluation evidence, each answer showing its source and freshness.
 *
 * Shown to a member whose role reads events or evals; any other is told their
 * role cannot read its aggregates. It shows no freshness of its own, since
 * every answer states its own.
 */
export function RaspAssistantPage() {
  const me = useRaspMe();
  const canReadEvents = useRaspCan('events:read');
  const canReadEvals = useRaspCan('eval:read');

  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.assistant.title')}
        subtitle={akMT('rasp.assistant.subtitle')}
        meta={<AssistantChip />}
        actions={
          <AkButton asChild variant="outlined" color="neutral">
            <Link to="/dashboard/rasp/apps">
              <AkIcon name="material-symbols:arrow-back" />
              {akMT('rasp.assistant.backToApps')}
            </Link>
          </AkButton>
        }
      />

      {me.isPending && <RaspLoadingState />}

      {me.isError && <RaspErrorState error={me.error} onRetry={() => void me.refetch()} />}

      {me.data && (canReadEvents || canReadEvals) && <RaspAssistantConversation />}

      {me.data && !canReadEvents && !canReadEvals && (
        <RaspPanel title={akMT('rasp.assistant.panelTitle')}>
          <RaspPanelBody>
            <AkTypography variant="body2" data-test-rasp-assistant-no-scope>
              {akMT('rasp.assistant.noScope')}
            </AkTypography>
          </RaspPanelBody>
        </RaspPanel>
      )}
    </RaspPage>
  );
}
