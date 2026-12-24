import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { rateLimitStore } from '@irene/api/stores/rate-limit';
import { storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import {
  buildConversation,
  buildConversationDetail,
  buildConversationMessage,
  buildSession,
  buildTurn,
} from '@tests/factories';

import { renderAtRoute } from '@tests/render';
import { mockEventStreamMissing, mockReporting } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

const at = '2026-12-02T10:00:00Z';

/** A turn Luna is working on. */
const runningTurn = () =>
  buildTurn({
    status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
    kind: null,
    reply: null,
    report: null,
    thought_seconds: null,
  });

describe('a conversation read from Luna', () => {
  /* These read the events by polling; the stream has tests of its own. */
  beforeEach(() => {
    mockEventStreamMissing();
    storeSession(buildSession());
    mockReporting();
  });

  it('reads the events while the conversation runs, shows their steps, and ends with the reply', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running' });

    const finished = buildTurn({
      ...turn,
      kind: 'reply',
      reply: 'All done',
      report: null,
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED,
      thought_seconds: 2,
    });

    const afters: (string | null)[] = [];
    let reads = 0;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(
          reads > 1
            ? buildConversationDetail([finished], {
                conversation: { ...conversation, status: 'idle' },
              })
            : buildConversationDetail([turn], { conversation })
        )
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), ({ request }) => {
        afters.push(new URL(request.url).searchParams.get('after'));
        reads += 1;

        return HttpResponse.json(
          reads === 1
            ? {
                events: [
                  {
                    id: 1,
                    turn: turn.id,
                    type: 'step',
                    created_on: at,
                    payload: { kind: 'x', label: 'Running the query', at },
                  },
                ],
                next_after: 1,
                conversation: { status: 'running', version: 2 },
              }
            : {
                events: [
                  {
                    id: 2,
                    turn: turn.id,
                    type: 'reply',
                    created_on: at,
                    payload: { text: 'All done', kind: 'reply' },
                  },
                  {
                    id: 3,
                    turn: turn.id,
                    type: 'state',
                    created_on: at,
                    payload: { status: 'idle' },
                  },
                ],
                next_after: 3,
                conversation: { status: 'idle', version: 3 },
              }
        );
      })
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    expect(
      await screen.findByText('Running the query', { selector: '[data-shimmer]' })
    ).toBeInTheDocument();

    expect(await screen.findByText('All done', undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(afters.slice(0, 2)).toEqual(['0', '1']);
  }, 12000);

  it('reads a conversation again and says the message once more when it changed since it was read', async () => {
    const turn = buildTurn();
    const conversation = buildConversation({ version: 4 });
    const bodies: unknown[] = [];
    let attempts = 0;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(
          buildConversationDetail([turn], {
            conversation: { ...conversation, version: attempts === 0 ? 4 : 6 },
          })
        )
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'idle', version: attempts === 0 ? 4 : 6 },
        })
      ),
      http.post(
        buildAPITestURL(ConversationEndpoints.messages(conversation.id)),
        async ({ request }) => {
          bodies.push(await request.json());
          attempts += 1;

          return attempts === 1
            ? HttpResponse.json(
                { message: 'Changed', error_code: 'VERSION_CONFLICT' },
                { status: 409 }
              )
            : HttpResponse.json(
                {
                  conversation: { ...conversation, status: 'running', version: 7 },
                  message: {
                    id: 1,
                    text: 'Only Android',
                    mode: 'send',
                    status: 'delivered',
                    starts_turn: false,
                    turn: 9,
                    answers: null,
                    idempotency_key: null,
                    created_on: at,
                  },
                  turn: null,
                  last_event_id: 5,
                },
                { status: 201 }
              );
        }
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.type(
      await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') }),
      'Only Android{Enter}'
    );

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[0]).toMatchObject({ text: 'Only Android', mode: 'send', version: 4 });
    expect(bodies[1]).toMatchObject({ text: 'Only Android', mode: 'send', version: 6 });
  }, 12000);

  it('queues every message typed while a turn runs, with Enter or Ctrl + Enter alike', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running', version: 3 });
    const bodies: { mode: string }[] = [];

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.post(
        buildAPITestURL(ConversationEndpoints.messages(conversation.id)),
        async ({ request }) => {
          const body = (await request.json()) as { mode: string; text: string };

          bodies.push(body);

          return HttpResponse.json(
            {
              conversation,
              message: {
                id: bodies.length,
                text: body.text,
                mode: body.mode,
                status: body.mode === 'queue' ? 'queued' : 'pending',
                starts_turn: false,
                turn: null,
                answers: null,
                idempotency_key: null,
                created_on: at,
              },
              turn: null,
              last_event_id: 5,
            },
            { status: 201 }
          );
        }
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await screen.findByRole('textbox', {
      name: akMT('reportModule.chat.composer.label'),
    });

    await userEvent.type(box, 'first{Enter}');
    await userEvent.type(box, 'later{Control>}{Enter}{/Control}');

    await waitFor(() => expect(bodies.map((body) => body.mode)).toEqual(['queue', 'queue']));
  }, 12000);

  it('stops the running turn through the conversation', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running' });
    let cancelled = false;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.post(buildAPITestURL(ConversationEndpoints.cancel(conversation.id)), () => {
        cancelled = true;

        return new HttpResponse(null, { status: 204 });
      })
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.chat.stop') })
    );

    await waitFor(() => expect(cancelled).toBe(true));
  }, 12000);

  it('says it is stopping once Stop is pressed, and says Stop did not get through when the network drops it', async () => {
    const turn = runningTurn();
    const conversation = buildConversation({ status: 'running' });
    const notifyError = vi.spyOn(akNotify, 'error').mockReturnValue('');
    let answer: () => void = () => undefined;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.post(
        buildAPITestURL(ConversationEndpoints.cancel(conversation.id)),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => resolve(HttpResponse.error());
          })
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.chat.stop') })
    );

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.chat.stopping') })
    ).toBeDisabled();

    answer();

    await waitFor(() =>
      expect(notifyError).toHaveBeenCalledWith(akMT('reportModule.chat.stopFailed'))
    );

    expect(
      await screen.findByRole('button', { name: akMT('reportModule.chat.stop') })
    ).toBeEnabled();

    notifyError.mockRestore();
  }, 12000);

  it('keeps the text in the box and says why when sending fails, and sends it again on retry', async () => {
    const turn = buildTurn();
    const conversation = buildConversation();
    let attempts = 0;

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'idle', version: 1 },
        })
      ),
      http.post(buildAPITestURL(ConversationEndpoints.messages(conversation.id)), () => {
        attempts += 1;

        return attempts === 1
          ? HttpResponse.json({ message: 'Luna is unavailable', error_code: 'X' }, { status: 500 })
          : HttpResponse.json(
              {
                conversation,
                message: {
                  id: 1,
                  text: 'Only Android',
                  mode: 'send',
                  status: 'delivered',
                  starts_turn: true,
                  turn: 9,
                  answers: null,
                  idempotency_key: null,
                  created_on: at,
                },
                turn: null,
                last_event_id: 5,
              },
              { status: 201 }
            );
      })
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await screen.findByRole('textbox', {
      name: akMT('reportModule.chat.composer.label'),
    });

    await userEvent.type(box, 'Only Android{Enter}');

    expect(await screen.findByText('Luna is unavailable')).toBeInTheDocument();
    expect(box).toHaveValue('Only Android');

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.retry') }));

    await waitFor(() => expect(box).toHaveValue(''));
    expect(attempts).toBe(2);
  }, 12000);

  it('empties the composer once the first message is taken, so each queued message carries only its own text', async () => {
    const conversation = buildConversation({ status: 'running' });
    const turn = runningTurn();

    const first = buildConversationMessage({
      id: 1,
      text: 'First question',
      turn: turn.id,
      starts_turn: true,
    });

    const posted: { text: string; mode: string }[] = [];
    const messages = [first];

    server.use(
      http.post(buildAPITestURL(ConversationEndpoints.list()), () =>
        HttpResponse.json({ conversation, message: first, turn, last_event_id: 2 }, { status: 201 })
      ),
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation, messages }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 2,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.post(
        buildAPITestURL(ConversationEndpoints.messages(conversation.id)),
        async ({ request }) => {
          const body = (await request.json()) as { text: string; mode: 'send' | 'queue' };

          const message = buildConversationMessage({
            id: messages.length + 1,
            text: body.text,
            mode: body.mode,
            status: body.mode === 'queue' ? 'queued' : 'pending',
            turn: null,
          });

          posted.push(body);
          messages.push(message);

          return HttpResponse.json(
            { conversation, message, turn: null, last_event_id: 2 },
            { status: 201 }
          );
        }
      )
    );

    await renderAtRoute('/dashboard/reports/generate');

    const box = () =>
      screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

    await userEvent.type(
      await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') }),
      'First question{Enter}'
    );

    await waitFor(() => expect(box()).toHaveValue(''));
    await screen.findByRole('button', { name: akMT('reportModule.chat.stop') });

    await userEvent.type(box(), 'only critical{Enter}');

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'only critical' }),
      })
    ).toBeInTheDocument();

    await userEvent.type(box(), 'then email it{Enter}');

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'then email it' }),
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.queue.remove', { text: 'then email it' }),
      })
    ).toBeInTheDocument();

    expect(posted.map(({ text, mode }) => ({ text, mode }))).toEqual([
      { text: 'only critical', mode: 'queue' },
      { text: 'then email it', mode: 'queue' },
    ]);
  }, 15000);

  /* A running conversation with one queued message; once `delivered` is set the detail lists it as sent, as the backend does after the message was taken. */
  const mockQueuedMessage = () => {
    const conversation = buildConversation({ status: 'running' });
    const turn = runningTurn();

    const queued = buildConversationMessage({
      id: 9,
      text: 'then email it',
      status: 'queued',
      mode: 'queue',
      turn: null,
    });

    const state = { calls: [] as string[], delivered: false, late: false, detailReads: 0 };

    const tooLate = () => {
      state.delivered = true;

      return HttpResponse.json({ error_code: 'MESSAGE_NOT_QUEUED' }, { status: 409 });
    };

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () => {
        state.detailReads += 1;

        return HttpResponse.json(
          buildConversationDetail([turn], {
            conversation,
            messages: [
              state.delivered ? { ...queued, status: 'delivered', turn: turn.id } : queued,
            ],
          })
        );
      }),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 2,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.patch(
        buildAPITestURL(ConversationEndpoints.message(conversation.id, queued.id)),
        async ({ request }) => {
          state.calls.push(`patch ${JSON.stringify(await request.json())}`);

          return tooLate();
        }
      ),
      http.delete(
        buildAPITestURL(ConversationEndpoints.message(conversation.id, queued.id)),
        () => {
          state.calls.push('delete');

          return state.late ? tooLate() : new HttpResponse(null, { status: 204 });
        }
      )
    );

    return { conversation, queued, state };
  };

  const queueButton = (name: 'edit' | 'sendNow' | 'remove', text: string) =>
    screen.findByRole('button', { name: akMT(`reportModule.chat.queue.${name}`, { text }) });

  /* A new chat whose first POST is held open until `release`, so follow-ups are typed while the conversation is being created. */
  const mockSlowStart = (outcome: 'ok' | 'fail') => {
    const conversation = buildConversation({ status: 'running' });
    const turn = runningTurn();

    const first = buildConversationMessage({
      id: 1,
      text: 'First question',
      turn: turn.id,
      starts_turn: true,
    });

    const messages = [first];
    const posted: { text: string; mode: string }[] = [];
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => (release = resolve));

    server.use(
      http.post(buildAPITestURL(ConversationEndpoints.list()), async ({ request }) => {
        const body = (await request.json()) as { idempotency_key?: string };

        /* Luna keeps the key on the message it creates, as it does for real. */
        first.idempotency_key = body.idempotency_key ?? null;
        await gate;

        return outcome === 'ok'
          ? HttpResponse.json(
              { conversation, message: first, turn, last_event_id: 2 },
              { status: 201 }
            )
          : HttpResponse.json({ message: 'Luna is unavailable', error_code: 'X' }, { status: 500 });
      }),
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([turn], { conversation, messages }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 2,
          conversation: { status: 'running', version: 3 },
        })
      ),
      http.post(
        buildAPITestURL(ConversationEndpoints.messages(conversation.id)),
        async ({ request }) => {
          const body = (await request.json()) as { text: string; mode: 'send' | 'queue' };

          const message = buildConversationMessage({
            id: messages.length + 1,
            text: body.text,
            mode: body.mode,
            status: 'queued',
            turn: null,
          });

          posted.push(body);
          messages.push(message);

          return HttpResponse.json(
            { conversation, message, turn: null, last_event_id: 2 },
            { status: 201 }
          );
        }
      )
    );

    return { release, posted };
  };

  const composerBox = () =>
    screen.getByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

  it('empties the composer at once and queues follow-ups typed while the first message starts the conversation, in order', async () => {
    const { release, posted } = mockSlowStart('ok');

    await renderAtRoute('/dashboard/reports/generate');
    await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

    await userEvent.type(composerBox(), 'First question{Enter}');
    expect(composerBox()).toHaveValue('');

    await userEvent.type(composerBox(), 'Only Android apps{Enter}');
    expect(composerBox()).toHaveValue('');

    await userEvent.type(composerBox(), 'Also add the app version{Enter}');
    expect(composerBox()).toHaveValue('');

    const rows = () => document.querySelectorAll('[data-test-queue-row]');

    expect([...rows()].map((row) => row.textContent)).toEqual([
      expect.stringContaining('Only Android apps'),
      expect.stringContaining('Also add the app version'),
    ]);

    expect(posted).toEqual([]);

    release();

    await waitFor(() =>
      expect(posted).toEqual([
        expect.objectContaining({ text: 'Only Android apps', mode: 'queue' }),
        expect.objectContaining({ text: 'Also add the app version', mode: 'queue' }),
      ])
    );

    expect(
      await screen.findByRole('button', {
        name: akMT('reportModule.chat.queue.sendNow', { text: 'Also add the app version' }),
      })
    ).toBeInTheDocument();

    expect(composerBox()).toHaveValue('');
  }, 15000);

  it('keeps the first message on screen, once, while the address moves to the new conversation, never the examples again', async () => {
    const { release } = mockSlowStart('ok');

    const { router } = await renderAtRoute('/dashboard/reports/generate');
    await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

    /* Every state the page passes through, so a flash between two renders is caught, not only where it ends. */
    let examplesAfterSend = false;
    let mostUserMessages = 0;

    const observer = new MutationObserver(() => {
      const userMessages = document.querySelectorAll('[data-test-user-message]').length;

      mostUserMessages = Math.max(mostUserMessages, userMessages);

      examplesAfterSend ||=
        mostUserMessages > 0 && document.querySelector('[data-test-chat-empty]') !== null;
    });

    observer.observe(document.body, { subtree: true, childList: true });

    await userEvent.type(composerBox(), 'First question{Enter}');
    await screen.findByText('First question');

    release();

    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(/\/dashboard\/reports\/generate\/.+/)
    );

    await screen.findByRole('button', { name: akMT('reportModule.chat.stop') });

    observer.disconnect();

    expect(examplesAfterSend).toBe(false);
    /* The message being sent hands over to the conversation's copy of it: never both at once. */
    expect(mostUserMessages).toBe(1);
    expect(document.querySelectorAll('[data-test-user-message]')).toHaveLength(1);
  }, 15000);

  it('puts every typed text back, in order, when the first message cannot start the conversation', async () => {
    const { release, posted } = mockSlowStart('fail');

    await renderAtRoute('/dashboard/reports/generate');
    await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

    await userEvent.type(composerBox(), 'First question{Enter}');
    await userEvent.type(composerBox(), 'Only Android apps{Enter}');
    await userEvent.type(composerBox(), 'Also add the app version{Enter}');
    await userEvent.type(composerBox(), 'half typed');

    release();

    await waitFor(() =>
      expect(composerBox()).toHaveValue(
        'First question\nOnly Android apps\nAlso add the app version\nhalf typed'
      )
    );

    expect(posted).toEqual([]);
    expect(document.querySelectorAll('[data-test-queue-row]')).toHaveLength(0);
  }, 15000);

  it('moves a queued message back to the composer, replacing what was typed, and removes one', async () => {
    const { conversation, queued, state } = mockQueuedMessage();

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await screen.findByRole('textbox', {
      name: akMT('reportModule.chat.composer.label'),
    });

    await userEvent.type(box, 'half a thought');
    await userEvent.click(await queueButton('edit', queued.text));

    await waitFor(() => expect(box).toHaveValue('then email it'));
    expect(box).toHaveFocus();
    expect(box).toHaveProperty('selectionStart', 'then email it'.length);
    expect(state.calls).toEqual(['delete']);

    await userEvent.click(await queueButton('remove', queued.text));
    await waitFor(() => expect(state.calls).toEqual(['delete', 'delete']));
  }, 15000);

  it.each(['edit', 'sendNow'] as const)(
    'reads the conversation again when %s comes too late: the row is gone, the message is listed as sent and the composer is untouched',
    async (action) => {
      const { conversation, queued, state } = mockQueuedMessage();

      state.late = true;

      await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

      const box = await screen.findByRole('textbox', {
        name: akMT('reportModule.chat.composer.label'),
      });

      await userEvent.type(box, 'half a thought');

      const reads = state.detailReads;

      await userEvent.click(await queueButton(action, queued.text));

      await waitFor(() => expect(state.detailReads).toBeGreaterThan(reads));
      await waitFor(() => expect(document.querySelector('[data-test-queue-row]')).toBeNull());

      expect(screen.getByText(queued.text)).toBeInTheDocument();
      expect(box).toHaveValue('half a thought');
    },
    15000
  );

  it('says why a queued message could not be removed when Luna refuses it for another reason', async () => {
    const { conversation, queued } = mockQueuedMessage();
    const notifyError = vi.spyOn(akNotify, 'error').mockReturnValue('');

    server.use(
      http.delete(buildAPITestURL(ConversationEndpoints.message(conversation.id, queued.id)), () =>
        HttpResponse.json({ message: 'Luna is unavailable', error_code: 'X' }, { status: 500 })
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);
    await userEvent.click(await queueButton('remove', queued.text));

    await waitFor(() => expect(notifyError).toHaveBeenCalledWith('Luna is unavailable'));

    notifyError.mockRestore();
  }, 15000);

  it('hands a queued message to the running turn with Send now, and reads the conversation again', async () => {
    const { conversation, queued, state } = mockQueuedMessage();
    const bodies: unknown[] = [];

    server.use(
      http.patch(
        buildAPITestURL(ConversationEndpoints.message(conversation.id, queued.id)),
        async ({ request }) => {
          bodies.push(await request.json());

          return HttpResponse.json({
            message: { ...queued, mode: 'send', status: 'pending' },
            conversation,
          });
        }
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const reads = await waitFor(() => {
      expect(state.detailReads).toBeGreaterThan(0);

      return state.detailReads;
    });

    await userEvent.click(await queueButton('sendNow', queued.text));

    await waitFor(() => expect(bodies).toEqual([{ mode: 'send' }]));
    await waitFor(() => expect(state.detailReads).toBeGreaterThan(reads));
  }, 15000);

  it('drops a message held while the conversation starts, so it is never posted', async () => {
    const { release, posted } = mockSlowStart('ok');

    await renderAtRoute('/dashboard/reports/generate');
    await screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

    await userEvent.type(composerBox(), 'First question{Enter}');
    await userEvent.type(composerBox(), 'Only Android apps{Enter}');
    await userEvent.click(await queueButton('remove', 'Only Android apps'));

    expect(document.querySelectorAll('[data-test-queue-row]')).toHaveLength(0);

    release();

    await screen.findByRole('button', { name: akMT('reportModule.chat.stop') });
    expect(posted).toEqual([]);
  }, 15000);

  it.each([
    ['says Luna’s reason when it refuses to stop', 500, true],
    ['says nothing more when stopping is rate limited', 429, false],
  ] as const)(
    '%s, and offers Stop again',
    async (_case, status, notified) => {
      /* A running conversation whose turns are all done: Stop still asks Luna, with no turn to mark. */
      const conversation = buildConversation({ status: 'running' });
      const notifyError = vi.spyOn(akNotify, 'error').mockReturnValue('');
      let asked = false;

      server.use(
        http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
          HttpResponse.json(
            buildConversationDetail([buildTurn({ kind: 'reply', report: null })], { conversation })
          )
        ),
        http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
          HttpResponse.json({
            events: [],
            next_after: 0,
            conversation: { status: 'running', version: 3 },
          })
        ),
        http.post(buildAPITestURL(ConversationEndpoints.cancel(conversation.id)), () => {
          asked = true;

          return HttpResponse.json({ message: 'Cannot stop now', error_code: 'X' }, { status });
        })
      );

      await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

      await userEvent.click(
        await screen.findByRole('button', { name: akMT('reportModule.chat.stop') })
      );

      await waitFor(() => expect(asked).toBe(true));

      expect(
        await screen.findByRole('button', { name: akMT('reportModule.chat.stop') })
      ).toBeEnabled();

      if (notified) {
        await waitFor(() => expect(notifyError).toHaveBeenCalledWith('Cannot stop now'));
      } else {
        expect(notifyError).not.toHaveBeenCalledWith('Cannot stop now');
      }

      notifyError.mockRestore();
      act(() => rateLimitStore.getState().clearThrottle());
    },
    15000
  );

  it('adds the turn a message starts after the ones already read, keeping the message once', async () => {
    const done = buildTurn();
    const started = runningTurn();
    const conversation = buildConversation();

    const message = buildConversationMessage({
      text: started.query,
      turn: started.id,
      starts_turn: true,
    });

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        HttpResponse.json(buildConversationDetail([done], { conversation, messages: [message] }))
      ),
      http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
        HttpResponse.json({
          events: [],
          next_after: 0,
          conversation: { status: 'idle', version: conversation.version },
        })
      ),
      http.post(buildAPITestURL(ConversationEndpoints.messages(conversation.id)), () =>
        HttpResponse.json(
          {
            conversation: { ...conversation, status: 'running' },
            message,
            turn: started,
            last_event_id: 0,
          },
          { status: 201 }
        )
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);
    await screen.findByText(done.query);

    await userEvent.type(composerBox(), `${started.query}{Enter}`);

    expect(await screen.findByText(started.query)).toBeInTheDocument();
    expect(screen.getByText(done.query)).toBeInTheDocument();
  }, 15000);
});
