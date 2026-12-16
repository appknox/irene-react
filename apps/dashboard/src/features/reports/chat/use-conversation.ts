import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useMemo, useRef, useState } from 'react';

import {
  getApiErrorPayload,
  getApiErrorStatus,
  isNetworkError,
  isRateLimited,
  unlessRateLimited,
} from '@irene/api/utils/errors';

import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import type {
  ApiConversationDetail,
  ApiConversationMessage,
  ApiMessageCreate,
  ApiMessageSent,
  ApiReportAnswers,
} from '@irene/api/services/conversation';

import {
  conversationKeys,
  conversationOptions,
  isTurnDone,
} from '@/features/reports/queries/reports';

import { getReportChatSource } from '@/features/reports/chat/data-source';
import { isTurnLive, markTurnLive } from '@/features/reports/chat/live-turns';
import { buildMessages } from '@/features/reports/chat/messages';
import { NO_PROGRESS, useEventTransport } from '@/features/reports/chat/use-event-transport';
import { getLunaErrorMessage } from '@/features/reports/utils';
import type { ConversationProgress } from '@/features/reports/chat/events';

/** How a message leaves the composer: as the next turn, or queued after the running one. Steering is only done by Send now on a queued message. */
export type SendMode = 'send' | 'queue';

/** What sending a message takes: the words, how it is sent, and the answers when it replies to Luna's questions. */
interface OutgoingMessage {
  text: string;
  mode?: SendMode;
  answers?: ApiReportAnswers;
  /** Runs when Luna did not take the message, so the words can go back where they were typed. */
  onFailed?: () => void;
}

/**
 * A message as it is sent: with the idempotency key it keeps through a retry, so Luna takes it once and
 * the page knows it by that key once the conversation lists it.
 */
type KeyedMessage = OutgoingMessage & { key: string };

/** A message typed while the first one was still starting the conversation, kept in order until there is a conversation to post it to. */
interface HeldMessage {
  /** Negative, so it never meets a real message's id. */
  id: number;
  text: string;
  onFailed: () => void;
}

/** A fresh key, so a repeat of a request Luna already took starts nothing twice. */
const newKey = () => crypto.randomUUID();

/** Whether Luna refused a message because the conversation changed since it was read. */
const isVersionConflict = (error: unknown) =>
  getApiErrorPayload<{ error_code?: string }>(error)?.error_code === 'VERSION_CONFLICT';

/** Puts a sent message, and the turn it started, in the cached conversation. */
const withSent = (detail: ApiConversationDetail, sent: ApiMessageSent): ApiConversationDetail => ({
  conversation: sent.conversation,
  turns:
    sent.turn && !detail.turns.some((turn) => turn.id === sent.turn?.id)
      ? [...detail.turns, sent.turn]
      : detail.turns,
  messages: detail.messages.some((message) => message.id === sent.message.id)
    ? detail.messages
    : [...detail.messages, sent.message],
});

/** A held message drawn like a waiting one, so the queue lists it at once. */
const heldAsMessage = ({ id, text }: HeldMessage): ApiConversationMessage => ({
  id,
  text,
  mode: 'queue',
  status: 'pending',
  starts_turn: false,
  turn: null,
  answers: null,
  idempotency_key: null,
  created_on: new Date(0).toISOString(),
});

/**
 * One conversation with Luna: its turns and messages, the progress of the turn
 * running now, and sending, answering, retrying and stopping.
 *
 * The conversation lives in the query cache. While it runs, its events (over a
 * stream, or polled; see `useEventTransport`) are applied to the cached view:
 * steps, the reply, the report, questions, actions, messages handed over, and the
 * state. When a turn ends, or an event names a turn the view does not hold (a
 * queued message that started), the conversation is read again. Sending the
 * first message moves the page to the conversation's own address, with the turn
 * already in the cache so nothing flashes.
 *
 * @param addressId - The conversation the address names; left out, a new one starts with the first message.
 * @returns The turns and messages, the state of the page, and what the composer does.
 */
export function useConversation(addressId: string | undefined) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  /*
    The conversation the first message just created. The address names it a moment after the send
    settles (the router commits after the mutation), so until it does this is the conversation open:
    without it there would be one render with neither, which draws the examples again.
  */
  const [startedId, setStartedId] = useState<string | null>(null);

  if (startedId !== null && addressId !== undefined) {
    setStartedId(null);
  }

  const conversationId = addressId ?? startedId ?? undefined;
  const id = conversationId ?? '';

  const conversation = useQuery({
    ...conversationOptions(id),
    enabled: conversationId !== undefined,
  });

  const detail = conversation.data;
  const isRunning = detail?.conversation.status === 'running';
  const progressKey = conversationKeys.progress(id);

  /* The steps and the cursor are cached like the conversation, so reading them re-renders as the events arrive. */
  const { data: progress = NO_PROGRESS } = useQuery({
    queryKey: progressKey,
    queryFn: () => NO_PROGRESS,
    staleTime: Infinity,
    enabled: conversationId !== undefined,
  });

  const { connectionLost } = useEventTransport(conversationId, {
    isLoaded: detail !== undefined,
    isRunning,
    after: progress.after,
  });

  const turns = useMemo(() => detail?.turns ?? [], [detail]);
  const workingOn = turns.find((turn) => !isTurnDone(turn)) ?? null;

  /** Writes what a send answered into the cache, and starts reading its events. */
  const settle = (sent: ApiMessageSent) => {
    queryClient.setQueryData(
      conversationKeys.detail(sent.conversation.id),
      (current: ApiConversationDetail | undefined) =>
        withSent(current ?? { conversation: sent.conversation, turns: [], messages: [] }, sent)
    );

    if (sent.turn) {
      markTurnLive(sent.turn.id);
    }

    /* The response says how far the log had got, so the events read start after what it already shows. */
    queryClient.setQueryData(
      conversationKeys.progress(sent.conversation.id),
      (current: ConversationProgress | undefined) => ({
        steps: current?.steps ?? {},
        kinds: current?.kinds ?? {},
        after: Math.max(current?.after ?? 0, sent.last_event_id),
      })
    );

    void queryClient.invalidateQueries({
      queryKey: [...conversationKeys.progress(sent.conversation.id), 'poll'],
    });
  };

  const [held, setHeld] = useState<HeldMessage[]>([]);
  const heldRef = useRef<HeldMessage[]>([]);
  const heldCount = useRef(0);

  const keepHeld = (next: HeldMessage[]) => {
    heldRef.current = next;
    setHeld(next);
  };

  /** Posts the held messages one after another as queued messages, once the conversation exists. */
  const postHeld = async (conversationKey: string) => {
    for (const message of heldRef.current) {
      try {
        settle(
          await getReportChatSource().postMessage(conversationKey, {
            text: message.text.trim() || undefined,
            mode: 'queue',
            idempotency_key: newKey(),
          })
        );
      } catch (error) {
        message.onFailed();
        akNotify.error(getLunaErrorMessage(error));
      }

      keepHeld(heldRef.current.filter((item) => item.id !== message.id));
    }
  };

  const send = useMutation({
    mutationFn: async ({
      text,
      mode = 'send',
      answers,
      key,
    }: KeyedMessage): Promise<ApiMessageSent> => {
      const source = getReportChatSource();

      const body = (version?: number): ApiMessageCreate => ({
        text: text.trim() || undefined,
        mode: mode === 'queue' ? 'queue' : 'send',
        answers,
        idempotency_key: key,
        version,
      });

      if (conversationId === undefined) {
        const started = await source.start({ text: text.trim(), idempotency_key: key });

        return started;
      }

      try {
        return await source.postMessage(conversationId, body(detail?.conversation.version));
      } catch (error) {
        if (!isVersionConflict(error)) {
          throw error;
        }

        /* The conversation changed since it was read: read it again and say it once more against what it is now. */
        const fresh = await queryClient.fetchQuery({
          ...conversationOptions(conversationId),
          staleTime: 0,
        });

        return source.postMessage(conversationId, body(fresh.conversation.version));
      }
    },
    /* Whether this send starts the conversation, decided when it is made rather than when it settles. */
    onMutate: () => ({ starts: conversationId === undefined }),
    onSuccess: (sent, _message, context) => {
      settle(sent);

      if (context.starts) {
        setStartedId(sent.conversation.id);
        void postHeld(sent.conversation.id);

        void navigate({
          to: '/dashboard/reports/generate/$conversationId',
          params: { conversationId: sent.conversation.id },
          replace: true,
        });
      }
    },
    onError: (_error, { onFailed }) => {
      /* The held follow-ups go back first, in reverse, so each lands in front of the last and the order reads as typed. */
      const waiting = heldRef.current;

      setHeld([]);
      [...waiting].reverse().forEach((message) => message.onFailed());
      onFailed?.();
    },
  });

  /* A message already delivered, started or removed answers 409: the conversation is read again and shows what happened, with nothing to report. */
  const refreshAfterQueueChange = () =>
    queryClient.invalidateQueries({ queryKey: conversationKeys.detail(id), exact: true });

  const onQueueError = unlessRateLimited((error: unknown) => {
    if (getApiErrorStatus(error) !== HTTP_STATUS_CODES.CONFLICT) {
      akNotify.error(getLunaErrorMessage(error));
    }
  });

  const remove = useMutation({
    mutationFn: (messageId: number) => getReportChatSource().removeMessage(id, messageId),
    onSettled: refreshAfterQueueChange,
    onError: onQueueError,
  });

  const update = useMutation({
    mutationFn: ({ messageId, ...body }: { messageId: number; mode: 'send' }) =>
      getReportChatSource().updateMessage(id, messageId, body),
    onSuccess: (_updated, { mode }) => {
      if (mode === 'send') {
        void queryClient.invalidateQueries({ queryKey: [...progressKey, 'poll'] });
      }
    },
    onSettled: refreshAfterQueueChange,
    onError: onQueueError,
  });

  /* The turn Stop was asked for: it reads "Stopping…" from the click until it ends, or until the request fails. */
  const [stopping, setStopping] = useState<number | null>(null);

  const cancel = useMutation({
    mutationFn: () => getReportChatSource().cancel(id),
    onMutate: () => setStopping(workingOn?.id ?? null),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...progressKey, 'poll'] }),
    onError: (error) => {
      setStopping(null);

      /* A Stop that never reached Luna says so: the turn goes on, and Stop is there to press again. */
      if (!isRateLimited(error)) {
        akNotify.error(
          isNetworkError(error) ? akMT('reportModule.chat.stopFailed') : getLunaErrorMessage(error)
        );
      }
    },
  });

  const isStopping = stopping !== null && stopping === workingOn?.id;

  /* While the first message creates the conversation there is nothing to post to: only a new chat's own send is in flight. */
  const isStarting = conversationId === undefined && send.isPending;

  /* A message is on its way until the conversation lists it; from then on the conversation draws it, once. */
  const isListed = (key: string) =>
    detail?.messages.some((m) => m.idempotency_key === key) ?? false;

  const sending =
    send.isPending && !isListed(send.variables.key) ? send.variables.text.trim() : null;

  const liveIds = new Set(turns.filter((turn) => isTurnLive(turn.id)).map((turn) => turn.id));

  const messages = buildMessages(
    { turns, messages: detail?.messages ?? [], steps: progress.steps, kinds: progress.kinds },
    liveIds
  );

  return {
    turns,
    messages,
    /** The conversation's title: the first message until the first report, then that report's title. */
    title: detail?.conversation.title ?? null,
    isLoading: conversationId !== undefined && conversation.isPending,
    error: conversationId !== undefined && conversation.isError ? conversation.error : null,
    /** The message being sent, before Luna has taken it. */
    sending,
    /** Why the last send failed, to show beside the composer, and a way to say it again. */
    sendError: send.isError ? getLunaErrorMessage(send.error) : null,
    retrySend: () => send.isError && send.mutate(send.variables),
    /** The words of the failed send, so a retry can take them out of the box where they were put back. */
    failedText: send.isError ? send.variables.text : null,
    dismissSendError: () => send.isError && send.reset(),
    isRunning: send.isPending || isRunning || workingOn !== null,
    /** Whether Stop was asked for the running turn, which then reads "Stopping…" until it ends. */
    isStopping,
    /** Whether the connection to Luna is lost while a turn runs, so the page says it is reconnecting. */
    connectionLost,
    /** Whether the first message is still creating the conversation, so more can only be held for it. */
    isStarting,
    /** A message can go into the running turn or the queue, or be held while the first one creates the conversation. */
    canPost: isStarting || (conversationId !== undefined && (isRunning || workingOn !== null)),
    /** Sends a message; its `onFailed` runs when Luna did not take it, so the words can go back to the composer. */
    send: (message: OutgoingMessage) => send.mutate({ ...message, key: newKey() }),
    /** Keeps a message typed while the conversation is being created, to be queued in order as soon as it exists. */
    hold: (text: string, onFailed: () => void) => {
      heldCount.current += 1;
      keepHeld([...heldRef.current, { id: -heldCount.current, text, onFailed }]);
    },
    /** The messages waiting for their turn or for the running one to read them, oldest first, then any still held. */
    queue: [
      ...(detail?.messages ?? []).filter(
        (message) => message.status === 'queued' || message.status === 'pending'
      ),
      ...held.map(heldAsMessage),
    ],
    removeQueued: (messageId: number) =>
      messageId < 0
        ? keepHeld(heldRef.current.filter((message) => message.id !== messageId))
        : remove.mutate(messageId),
    /** Takes a queued message out of the queue; false when it had already left it (or failed), so nothing was taken. */
    takeBackQueued: (messageId: number) =>
      remove.mutateAsync(messageId).then(
        () => true,
        () => false
      ),
    /** Hands a queued message to the running turn, or starts its turn when none is running. */
    sendQueuedNow: (messageId: number) => update.mutate({ messageId, mode: 'send' }),
    cancel: () => {
      if (!isStopping) {
        cancel.mutate();
      }
    },
  };
}
