import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { storeSession } from '@irene/api/utils/session';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { ApiConversation, ApiTurn } from '@irene/api/services/conversation';

import {
  buildConversation,
  buildConversationDetail,
  buildConversationMessage,
  buildSession,
  buildTurn,
} from '@tests/factories';

import { MOCK_QUESTION_CALLS } from '@tests/luna';
import { renderAtRoute } from '@tests/render';
import { lunaRefusal, mockEventStreamMissing, mockReporting } from '@tests/reports';
import { buildAPITestURL, server } from '@tests/server';

type PostOutcome = 'ok' | 'fail';

/**
 * Answers an idle conversation with these turns, and its messages endpoint with
 * each outcome in turn (the last one repeats).
 *
 * @returns The bodies the messages endpoint received.
 */
const mockConversation = (
  conversation: ApiConversation,
  turns: ApiTurn[],
  outcomes: PostOutcome[] = ['ok']
) => {
  const bodies: Record<string, unknown>[] = [];

  server.use(
    http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
      HttpResponse.json(buildConversationDetail(turns, { conversation }))
    ),
    http.get(buildAPITestURL(ConversationEndpoints.events(conversation.id)), () =>
      HttpResponse.json({
        events: [],
        next_after: 0,
        conversation: { status: 'idle', version: conversation.version },
      })
    ),
    http.post(
      buildAPITestURL(ConversationEndpoints.messages(conversation.id)),
      async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        const outcome = outcomes[Math.min(bodies.length, outcomes.length - 1)];

        bodies.push(body);

        return outcome === 'fail'
          ? HttpResponse.json({ message: 'Luna is unavailable', error_code: 'X' }, { status: 500 })
          : HttpResponse.json(
              {
                conversation,
                message: buildConversationMessage({ text: String(body.text ?? '') }),
                turn: null,
                last_event_id: 0,
              },
              { status: 201 }
            );
      }
    )
  );

  return bodies;
};

const composerBox = () =>
  screen.findByRole('textbox', { name: akMT('reportModule.chat.composer.label') });

describe('ReportChat', () => {
  beforeEach(() => {
    mockEventStreamMissing();
    storeSession(buildSession());
    mockReporting();
  });

  it('sends the answers to Luna’s questions, with the answers in words', async () => {
    const conversation = buildConversation();

    const asked = buildTurn({
      kind: 'question',
      questions: MOCK_QUESTION_CALLS,
      report: null,
    });

    const bodies = mockConversation(conversation, [asked]);

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.click(await screen.findByRole('radio', { name: /All apps/ }));

    await userEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`^${akMT('reportModule.chat.questions.next')}`),
      })
    );

    await userEvent.click(screen.getByRole('checkbox', { name: 'High' }));

    await userEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`^${akMT('reportModule.chat.questions.submit')}`),
      })
    );

    await waitFor(() =>
      expect(bodies).toEqual([
        expect.objectContaining({
          text: 'Apps: All apps. Severity: High',
          answers: {
            'call-1': { Apps: { selected: ['All apps'] }, Severity: { selected: ['High'] } },
          },
        }),
      ])
    );
  }, 15000);

  it('asks a failed turn’s question again from its Try again button', async () => {
    const conversation = buildConversation();

    const failed = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: 'Luna could not read the data',
      kind: null,
      report: null,
    });

    const bodies = mockConversation(conversation, [failed]);

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('reportModule.chat.retry') })
    );

    await waitFor(() => expect(bodies).toEqual([expect.objectContaining({ text: failed.query })]));
  }, 15000);

  it('says a conversation that is gone is not available', async () => {
    const conversation = buildConversation();

    server.use(
      http.get(buildAPITestURL(ConversationEndpoints.detail(conversation.id)), () =>
        lunaRefusal('Not found', HTTP_STATUS_CODES.NOT_FOUND)
      )
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    expect(await screen.findByText(akMT('reportModule.chat.notFound'))).toBeInTheDocument();
  }, 15000);

  it('takes the failed words out of the box on retry, keeping what was typed after them', async () => {
    const conversation = buildConversation();

    const bodies = mockConversation(
      conversation,
      [buildTurn({ kind: 'reply', report: null })],
      ['fail', 'ok']
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await composerBox();

    await userEvent.type(box, 'Only Android{Enter}');
    expect(await screen.findByText('Luna is unavailable')).toBeInTheDocument();

    await userEvent.type(box, '{Shift>}{Enter}{/Shift}and iOS');
    expect(box).toHaveValue('Only Android\nand iOS');

    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.retry') }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(box).toHaveValue('and iOS');
  }, 15000);

  it('leaves a box rewritten since the failure alone on retry', async () => {
    const conversation = buildConversation();

    const bodies = mockConversation(
      conversation,
      [buildTurn({ kind: 'reply', report: null })],
      ['fail', 'ok']
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await composerBox();

    await userEvent.type(box, 'Only Android{Enter}');
    expect(await screen.findByText('Luna is unavailable')).toBeInTheDocument();

    await userEvent.clear(box);
    await userEvent.type(box, 'Something else');
    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.retry') }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toMatchObject({ text: 'Only Android' });
    expect(box).toHaveValue('Something else');
  }, 15000);

  it('clears the failure once another message is sent', async () => {
    const conversation = buildConversation();

    const bodies = mockConversation(
      conversation,
      [buildTurn({ kind: 'reply', report: null })],
      ['fail', 'ok']
    );

    await renderAtRoute(`/dashboard/reports/generate/${conversation.id}`);

    const box = await composerBox();

    await userEvent.type(box, 'Only Android{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('Luna is unavailable');

    await userEvent.clear(box);
    await userEvent.type(box, 'Only iOS{Enter}');

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(screen.queryByText('Luna is unavailable')).not.toBeInTheDocument();
  }, 15000);
});
