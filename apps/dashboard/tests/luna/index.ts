import { http, HttpResponse } from 'msw';

import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { ReportEndpoints } from '@irene/api/services/report/endpoints';
import type { ApiReportPreviewRequest } from '@irene/api/services/report';

import type {
  ApiConversationCreate,
  ApiMessageCreate,
  ApiMessageUpdate,
} from '@irene/api/services/conversation';

import { FakeLuna, LunaRefusal } from '@tests/luna/fake-luna';
import { server } from '@tests/server';

export { FakeLuna } from '@tests/luna/fake-luna';
export * from '@tests/luna/fixtures';
export { GREETING_REPLY } from '@tests/luna/outcomes';

/** How often the fake's stream looks for events that have come due. */
const STREAM_TICK_MS = 50;

const encoder = new TextEncoder();

/** A path with its ids left as route parameters, so one handler answers every conversation. */
const conversationPath = (build: (id: string, messageId: string) => string) =>
  `*/${build('ID', 'MESSAGE').replace('ID', ':id').replace('MESSAGE', ':messageId')}`;

const reportPath = (build: (id: string) => string) => `*/${build('ID').replace('ID', ':id')}`;

/** Runs a fake call and answers with what it returns, or with the refusal it throws. */
const answer = (call: () => unknown, status = 200) => {
  try {
    const body = call();

    return body === undefined
      ? new HttpResponse(null, { status: 204 })
      : HttpResponse.json(body as Record<string, unknown>, { status });
  } catch (error) {
    if (error instanceof LunaRefusal) {
      return HttpResponse.json(error.body, { status: error.status });
    }

    throw error;
  }
};

/**
 * The conversation's events as server-sent events: each as it comes due, then
 * `end` once the conversation is idle. It stops when the page closes the
 * connection, as a server would.
 */
function _eventStream(luna: FakeLuna, id: string, after: number, signal: AbortSignal) {
  let timer: ReturnType<typeof setInterval> | undefined;
  let cursor = after;
  let open = true;

  return new ReadableStream<Uint8Array>({
    start(controller) {
      const stop = () => {
        clearInterval(timer);

        if (open) {
          open = false;
          controller.close();
        }
      };

      const tick = () => {
        for (const event of luna.eventsAfter(id, cursor)) {
          cursor = event.id;

          controller.enqueue(
            encoder.encode(
              `id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`
            )
          );
        }

        if (luna.isIdle(id)) {
          controller.enqueue(encoder.encode('event: end\ndata: {}\n\n'));
          stop();
        }
      };

      signal.addEventListener('abort', stop, { once: true });
      timer = setInterval(tick, STREAM_TICK_MS);
      tick();
    },
    cancel() {
      open = false;
      clearInterval(timer);
    },
  });
}

/**
 * Answers Luna's conversation and report endpoints from a fake that plays
 * conversations on a clock the test moves, so a test drives the page's real
 * requests through a whole turn: steps, the reply, a report, questions,
 * actions, queued and steering messages, and stopping.
 *
 * The wording of a message decides its outcome; see `decideOutcome`.
 *
 * @param options.now - The fake's clock, in milliseconds; the wall clock unless a test drives it.
 * @returns The fake, so a test can start a conversation of its own.
 */
export function mockLuna({ now }: { now?: () => number } = {}) {
  const luna = new FakeLuna(now);

  server.use(
    http.post(`*/${ConversationEndpoints.list()}`, async ({ request }) => {
      const body = (await request.json()) as ApiConversationCreate;

      return answer(() => luna.start(body), 201);
    }),
    http.get(conversationPath(ConversationEndpoints.detail), ({ params }) =>
      answer(() => luna.detail(String(params.id)))
    ),
    http.post(conversationPath(ConversationEndpoints.messages), async ({ params, request }) => {
      const body = (await request.json()) as ApiMessageCreate;

      return answer(() => luna.postMessage(String(params.id), body), 201);
    }),
    http.delete(conversationPath(ConversationEndpoints.message), ({ params }) =>
      answer(() => luna.removeMessage(String(params.id), Number(params.messageId)))
    ),
    http.patch(conversationPath(ConversationEndpoints.message), async ({ params, request }) => {
      const body = (await request.json()) as ApiMessageUpdate;

      return answer(() => luna.updateMessage(String(params.id), Number(params.messageId), body));
    }),
    http.post(conversationPath(ConversationEndpoints.cancel), ({ params }) =>
      answer(() => luna.cancel(String(params.id)))
    ),
    http.get(conversationPath(ConversationEndpoints.events), ({ params, request }) => {
      const after = Number(new URL(request.url).searchParams.get('after') ?? 0);

      return answer(() => luna.events(String(params.id), after));
    }),
    http.get(conversationPath(ConversationEndpoints.stream), ({ params, request }) => {
      const id = String(params.id);
      const after = Number(request.headers.get('Last-Event-ID') ?? 0);

      if (!luna.has(id)) {
        return HttpResponse.json({ message: 'Not found.' }, { status: 404 });
      }

      return new HttpResponse(_eventStream(luna, id, after, request.signal), {
        headers: { 'Content-Type': 'text/event-stream' },
      });
    }),
    http.get(reportPath(ReportEndpoints.detail), ({ params }) =>
      answer(() => luna.report(Number(params.id)))
    ),
    http.post(reportPath(ReportEndpoints.preview), async ({ params, request }) => {
      const body = (await request.json()) as ApiReportPreviewRequest;

      return answer(() => luna.preview(Number(params.id), body));
    })
  );

  return luna;
}
