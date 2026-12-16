import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { ApiConversationDetail, ApiConversationEvent } from '@irene/api/services/conversation';

import { getReportChatSource, getReportChatTransport } from '@/features/reports/chat/data-source';
import { applyEvents, type ConversationProgress } from '@/features/reports/chat/events';
import { runStream } from '@/features/reports/chat/stream/run-stream';
import { conversationKeys, EVENTS_POLL_MS } from '@/features/reports/queries/reports';

/** What the cursor is before any event has been read. */
export const NO_PROGRESS: ConversationProgress = { after: 0, steps: {}, kinds: {} };

/** How long the tab may stay hidden before the stream is closed; it opens again when the tab is shown. */
export const HIDDEN_STREAM_MS = 60_000;

/**
 * How long the stream may go without a word before the page says the connection
 * is lost: Luna writes a keep-alive every 15 seconds, so a missed one means trouble.
 */
export const CONNECTION_QUIET_MS = 20_000;

/** How often the page checks how long the stream has been quiet. */
const QUIET_CHECK_MS = 2_000;

/**
 * How a conversation's events reach the view.
 *
 * A running conversation is followed over its event stream, opened after the last
 * event seen. A stream that fails or closes without an end is opened again, and
 * after three tries events are polled every second instead, as they are whenever
 * `VITE_REPORT_CHAT_TRANSPORT=poll`. Both ways feed the same applier, so the view
 * behaves the same. When the stream ends the conversation is read once more. The
 * stream closes when the page goes, and while the tab has been hidden for a
 * minute, and there is at most one per conversation. When the browser comes
 * back online the conversation is read again and the stream opened afresh, as
 * the one open may have died with the network.
 *
 * A conversation that is not running is read once, for the steps of its turns.
 *
 * While it runs, the connection counts as lost when the browser is offline, the
 * stream has said nothing (not even a keep-alive) for `CONNECTION_QUIET_MS`, or
 * the last poll failed; the page says so until it hears from Luna again.
 *
 * @param conversationId - The conversation, once it has one.
 * @param state.isLoaded - Whether the conversation has been read.
 * @param state.isRunning - Whether it is running.
 * @param state.after - The id of the last event applied.
 * @returns Whether the connection to Luna is lost while the conversation runs.
 */
export function useEventTransport(
  conversationId: string | undefined,
  { isLoaded, isRunning, after }: { isLoaded: boolean; isRunning: boolean; after: number }
) {
  const queryClient = useQueryClient();
  const id = conversationId ?? '';
  /* Stable, since the stream's effect depends on it and a new key every render would reopen the stream. */
  const progressKey = useMemo(() => conversationKeys.progress(id), [id]);
  const [mode, setMode] = useState(getReportChatTransport);
  const [resumed, setResumed] = useState(0);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [quiet, setQuiet] = useState(false);
  /* When the stream last delivered anything, keep-alives included. */
  const lastHeard = useRef(0);

  const heard = useCallback(() => {
    lastHeard.current = Date.now();
    setQuiet(false);
  }, []);

  /** Applies events to the cached conversation and its progress, and reads the conversation again when they call for it. */
  const apply = useCallback(
    async (
      events: ApiConversationEvent[],
      status?: { status: 'idle' | 'running'; version: number }
    ) => {
      const current = queryClient.getQueryData<ApiConversationDetail>(conversationKeys.detail(id));
      const seen = queryClient.getQueryData<ConversationProgress>(progressKey) ?? NO_PROGRESS;

      if (!current) {
        return;
      }

      const applied = applyEvents(current, seen, events, status);

      queryClient.setQueryData(progressKey, applied.progress);

      if (events.length > 0 || (status && current.conversation.status !== status.status)) {
        queryClient.setQueryData(conversationKeys.detail(id), applied.detail);
      }

      if (applied.hasEnded || applied.hasUnknownTurn) {
        await queryClient.invalidateQueries({ queryKey: conversationKeys.detail(id), exact: true });
      }
    },
    [id, progressKey, queryClient]
  );

  const isStreaming = conversationId !== undefined && isLoaded && isRunning && mode === 'stream';

  useEffect(() => {
    if (!isStreaming) {
      return undefined;
    }

    const controller = new AbortController();
    let hiddenTimer: ReturnType<typeof setTimeout> | undefined;

    /* A stream (re)opening starts the quiet count again. */
    lastHeard.current = Date.now();

    const quietTimer = setInterval(() => {
      setQuiet(!document.hidden && Date.now() - lastHeard.current > CONNECTION_QUIET_MS);
    }, QUIET_CHECK_MS);

    const onVisibility = () => {
      if (document.hidden) {
        hiddenTimer = setTimeout(() => controller.abort(), HIDDEN_STREAM_MS);

        return;
      }

      clearTimeout(hiddenTimer);

      /* The stream was closed while the tab was away: open it again from the last event. */
      if (controller.signal.aborted) {
        setResumed((count) => count + 1);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);

    void runStream({
      open: (from, signal, onHeard) => getReportChatSource().stream(id, from, signal, onHeard),
      getAfter: () => queryClient.getQueryData<ConversationProgress>(progressKey)?.after ?? 0,
      onEvents: (events) => void apply(events),
      onHeard: heard,
      signal: controller.signal,
    }).then((outcome) => {
      if (outcome === 'end') {
        void queryClient.invalidateQueries({ queryKey: conversationKeys.detail(id), exact: true });
      } else if (outcome === 'fallback') {
        setMode('poll');
      }
    });

    return () => {
      controller.abort();
      clearTimeout(hiddenTimer);
      clearInterval(quietTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isStreaming, id, resumed, apply, heard, progressKey, queryClient]);

  useEffect(() => {
    if (conversationId === undefined) {
      return undefined;
    }

    const onOffline = () => setOffline(true);

    const onOnline = () => {
      setOffline(false);
      setMode(getReportChatTransport());
      setResumed((count) => count + 1);
      void queryClient.invalidateQueries({ queryKey: conversationKeys.detail(id), exact: true });
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [conversationId, id, queryClient]);

  /*
    Polls the events: every second while the conversation runs and the stream is not
    used, and once for a conversation opened without its steps.
  */
  const shouldRead = isRunning ? mode === 'poll' : after === 0;

  const poll = useQuery({
    queryKey: [...progressKey, 'poll'],
    enabled: conversationId !== undefined && isLoaded && shouldRead,
    refetchInterval: isRunning && mode === 'poll' ? EVENTS_POLL_MS : false,
    refetchOnWindowFocus: false,
    gcTime: 0,
    queryFn: async () => {
      const seen = queryClient.getQueryData<ConversationProgress>(progressKey) ?? NO_PROGRESS;
      const page = await getReportChatSource().events(id, seen.after);

      await apply(page.events, page.conversation);

      return page.next_after;
    },
  });

  const isPolling = isRunning && mode === 'poll';

  return {
    connectionLost: isRunning && (offline || (isStreaming && quiet) || (isPolling && poll.isError)),
  };
}
