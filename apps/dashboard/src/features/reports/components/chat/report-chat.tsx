import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import {
  AkConversation,
  AkConversationContent,
  AkConversationScrollButton,
} from '@irene/ui/ak-conversation';

import { getApiErrorStatus } from '@irene/api/utils/errors';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiConversationMessage } from '@irene/api/services/conversation';

import { ConversationSkeleton } from '@/features/reports/components/chat/assistant-skeleton';
import { Composer, type SubmitMode } from '@/features/reports/components/chat/composer';
import { EmptyConversation } from '@/features/reports/components/chat/empty-conversation';
import { MessageList } from '@/features/reports/components/chat/message-list';
import { MessageQueue } from '@/features/reports/components/chat/message-queue';
import { TemplateChips } from '@/features/reports/components/chat/template-chips';
import { ReportMessage } from '@/features/reports/components/report-view/report-message';
import { useConversation } from '@/features/reports/hooks/chat/use-conversation';
import { TurnOnSettings } from '@/features/reports/pages/generate/components/turn-on-settings';
import { findTemplate } from '@/features/reports/pages/templates/templates';
import { organizationAiSettingsOptions } from '@/features/reports/queries/reports';
import { useOrganization } from '@/hooks/use-organization';

/**
 * Takes a failed message back out of the box before it is sent again: all of it when the box holds
 * only that message, its first line when the reader has typed on under it, nothing otherwise.
 *
 * @param draft - What the box holds.
 * @param failed - The message that failed to send.
 * @returns What the box holds after.
 */
function _withoutFailed(draft: string, failed: string) {
  if (draft === failed) {
    return '';
  }

  const typedOn = `${failed}\n`;

  return draft.startsWith(typedOn) ? draft.slice(typedOn.length) : draft;
}

/**
 * The report assistant as a conversation: the example questions before the
 * first message, then each message with Luna's answer (live progress, a report
 * card, an action, questions or a reply), and the composer pinned below.
 *
 * The organization's own AI settings are read first: with AI reporting off
 * there (or unreadable), the page says how to switch it on instead.
 *
 * @param props.conversationId - The conversation to reopen; left out for a new report.
 */
export function ReportChat({ conversationId }: Readonly<{ conversationId?: string }>) {
  const organization = useOrganization();
  const settings = useQuery(organizationAiSettingsOptions(organization.selectedId()));
  const chat = useConversation(conversationId);
  const [draft, setDraft] = useState('');
  const composerInput = useRef<HTMLTextAreaElement>(null);
  const { template } = useSearch({ strict: false });
  const askedTemplate = useRef<string | undefined>(undefined);

  const canAskTemplate =
    settings.data?.reporting === true &&
    conversationId === undefined &&
    !chat.isLoading &&
    chat.messages.length === 0 &&
    !chat.sending;

  /* A template picked on the templates page is asked once as the first message; the address then moves to its conversation. */
  useEffect(() => {
    const picked = findTemplate(template);

    if (!canAskTemplate || !picked || askedTemplate.current === picked.id) {
      return;
    }

    askedTemplate.current = picked.id;
    chat.send({ text: picked.prompt, mode: 'send' });
  }, [canAskTemplate, template, chat]);

  if (settings.isPending) {
    return (
      <section className="flex flex-col gap-4 p-6" data-test-generate-loading>
        <AkSkeleton width="420px" height="32px" />

        <AkSkeleton height="180px" />

        <AkSkeleton height="240px" />
      </section>
    );
  }

  if (!settings.data?.reporting) {
    return <TurnOnSettings isOwner={organization.isOwner()} />;
  }

  if (chat.error) {
    return getApiErrorStatus(chat.error) === HTTP_STATUS_CODES.NOT_FOUND ? (
      <ReportMessage
        kind="noResults"
        title={akMT('reportModule.savedReports.notAvailableTitle')}
        body={akMT('reportModule.chat.notFound')}
      />
    ) : (
      <ReportMessage title={akMT('reportModule.chat.loadFailed')} body={akMT('pleaseTryAgain')} />
    );
  }

  /* A suggestion, an example, a retry or Rerun sends as it stands; while Luna works it waits its turn, so it never interrupts the running one. */
  const sendText = (text: string) => chat.send({ text, mode: chat.isRunning ? 'queue' : 'send' });

  /* The box empties at once. If Luna did not take the words they go back: into the empty box, or in front of what was typed since. */
  const putBack = (text: string) =>
    setDraft((current) => (current.trim() === '' ? text : `${text}\n${current}`));

  const submit = (mode: SubmitMode) => {
    const text = draft;

    chat.dismissSendError();
    setDraft('');

    /* While the first message creates the conversation, follow-ups wait here, in order, and are queued as soon as it exists. */
    if (chat.isStarting) {
      chat.hold(text, () => putBack(text));

      return;
    }

    chat.send({ text, mode, onFailed: () => putBack(text) });
  };

  /* Retrying sends the words again, so the copy put back in the box goes. */
  const retry = () => {
    const text = chat.failedText;

    if (text !== null) {
      setDraft((current) => _withoutFailed(current, text));
    }

    chat.retrySend();
  };

  /* Edit on a queued message takes it out of the queue and puts its words in the box, replacing what was there; if it already left the queue (the refetch then lists it as sent) the box is left alone. */
  const moveBackToComposer = async (message: ApiConversationMessage) => {
    if (await chat.takeBackQueued(message.id)) {
      flushSync(() => setDraft(message.text));

      const input = composerInput.current;

      input?.focus();
      input?.setSelectionRange(message.text.length, message.text.length);
    }
  };

  const title = chat.title ?? chat.turns[0]?.query;
  const isEmpty = !chat.isLoading && chat.messages.length === 0 && !chat.sending;

  return (
    <section className="flex h-full min-h-0 flex-col" data-test-generate-page data-test-report-chat>
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-border bg-background px-8">
        <AkTypography tag="h1" fontWeight="medium" className="truncate text-base">
          {title ?? akMT('reportModule.generateReport')}
        </AkTypography>
      </div>

      {/* Empty, the page centres the question, its box and the templates; once it starts, the conversation fills the page above the box, a size container so its latest exchange can be as tall as the view (100cqh). */}
      {isEmpty ? (
        <EmptyConversation />
      ) : (
        <AkConversation className="min-h-0 flex-1 [container-type:size]">
          <AkConversationContent className="mx-auto w-full max-w-205 gap-7 px-8 pt-8 pb-4">
            {chat.isLoading ? (
              <ConversationSkeleton />
            ) : (
              <MessageList chat={chat} onSend={sendText} onRerun={sendText} />
            )}
          </AkConversationContent>

          <AkConversationScrollButton aria-label={akMT('reportModule.chat.scrollToLatest')} />
        </AkConversation>
      )}

      {chat.sendError && (
        <div
          role="alert"
          className="mx-auto flex w-full max-w-205 items-center gap-3 px-8 pb-2"
          data-test-send-error
        >
          <AkTypography variant="body2" color="error" className="flex-1">
            {chat.sendError}
          </AkTypography>

          <AkButton
            variant="outlined"
            color="neutral"
            size="sm"
            onClick={retry}
            data-test-retry-send
          >
            {akMT('reportModule.chat.retry')}
          </AkButton>
        </div>
      )}

      <MessageQueue
        messages={chat.queue}
        onEdit={moveBackToComposer}
        onRemove={chat.removeQueued}
        onSendNow={chat.sendQueuedNow}
      />

      <Composer
        value={draft}
        onChange={setDraft}
        inputRef={composerInput}
        isRunning={chat.isRunning}
        canPost={chat.canPost}
        onSubmit={submit}
        onStop={chat.cancel}
        isStopping={chat.isStopping}
        placement={isEmpty ? 'centered' : 'pinned'}
      />

      {isEmpty && (
        <div className="mb-auto pb-12">
          <TemplateChips onSend={sendText} />
        </div>
      )}
    </section>
  );
}
