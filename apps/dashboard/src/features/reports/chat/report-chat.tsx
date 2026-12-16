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
import { AkChip } from '@irene/ui/ak-chip';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTypography } from '@irene/ui/ak-typography';
import ReportPromptIllustration from '@irene/ui/svgs/report-prompt-illustration.svg?react';

import type {
  ApiConversationMessage,
  ApiReportAnswers,
  ApiTurn,
} from '@irene/api/services/conversation';

import { AssistantMessage } from '@/features/reports/chat/components/assistant-message';
import { ConversationSkeleton } from '@/features/reports/chat/components/assistant-skeleton';
import { Composer, type SubmitMode } from '@/features/reports/chat/components/composer';
import { MessageQueue } from '@/features/reports/chat/components/message-queue';
import { ProgressSteps } from '@/features/reports/chat/components/progress-steps';
import { TemplateChips } from '@/features/reports/chat/components/template-chips';
import { UserMessage } from '@/features/reports/chat/components/user-message';
import { isReportChatMocked } from '@/features/reports/chat/data-source';
import { useConversation } from '@/features/reports/chat/use-conversation';
import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import { TurnOnSettings } from '@/features/reports/pages/generate/components/turn-on-settings';
import { findTemplate } from '@/features/reports/pages/templates/templates';
import { organizationAiSettingsOptions } from '@/features/reports/queries/reports';
import { ReportMessage } from '@/features/reports/report-view/report-message';
import { useOrganization } from '@/hooks/use-organization';

/** What stands above the question box before the first message: the illustration and the question. The box and the templates under it are the page's own, so the box keeps its focus when the conversation starts. */
function EmptyConversation() {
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

/**
 * The conversation's message list, with the reader's pending message at its end.
 *
 * The latest question and what follows it stand in a block at least as tall as
 * the conversation's view (less its bottom padding and the gap above), so as
 * the log keeps to its bottom the question sits at the top of the view, with
 * the progress and the report below it.
 */
function MessageList(
  props: Readonly<{
    chat: ReturnType<typeof useConversation>;
    onSend: (text: string) => void;
    onRerun: (text: string) => void;
  }>
) {
  const { chat, onSend, onRerun } = props;

  const answer = (answers: ApiReportAnswers, text: string) => chat.send({ text, answers });

  const renderMessage = (message: (typeof chat.messages)[number]) =>
    message.role === 'user' ? (
      <UserMessage
        key={message.id}
        text={message.parts[0]?.type === 'text' ? message.parts[0].text : ''}
        posted={message.posted}
        onRerun={onRerun}
      />
    ) : (
      <AssistantMessage
        key={message.id}
        message={message}
        turns={chat.turns}
        isRunning={chat.isRunning}
        isStopping={chat.isStopping}
        connectionLost={chat.connectionLost}
        onSuggest={onSend}
        onAnswer={answer}
        onRetry={(turn: ApiTurn) => chat.send({ text: turn.query })}
      />
    );

  const lastQuestion = chat.messages.map((message) => message.role).lastIndexOf('user');
  const latestFrom = chat.sending ? chat.messages.length : Math.max(lastQuestion, 0);

  return (
    <>
      {chat.messages.slice(0, latestFrom).map(renderMessage)}

      <div className="flex min-h-[calc(100cqh-2.75rem)] flex-col gap-7" data-test-latest-exchange>
        {chat.messages.slice(latestFrom).map(renderMessage)}

        {chat.sending && (
          <>
            <UserMessage text={chat.sending} />

            <ProgressSteps steps={[]} seconds={null} running />
          </>
        )}
      </div>
    </>
  );
}

/**
 * The report assistant as a conversation: the example questions before the
 * first message, then each message with Luna's answer (live progress, a report
 * card, an action, questions or a reply), and the composer pinned below.
 *
 * The organization's own AI settings are read first, as irene reads them: with
 * AI reporting off there (or unreadable), the page says how to switch it on.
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
      setDraft((current) =>
        current === text
          ? ''
          : current.startsWith(`${text}\n`)
            ? current.slice(text.length + 1)
            : current
      );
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

        {isReportChatMocked() && (
          <AkChip
            label={akMT('reportModule.chat.mockNotice')}
            variant="semi-filled"
            color="warn"
            size="small"
            data-test-mock-notice
          />
        )}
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
