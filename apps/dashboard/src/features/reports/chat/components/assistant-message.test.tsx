import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import type { ApiTurn } from '@irene/api/services/conversation';

import {
  MOCK_QUESTION_CALLS,
  MOCK_REPORT_TITLE,
} from '@/features/reports/chat/data-source/mock-fixtures';

import { setReportChatSource } from '@/features/reports/chat/data-source';
import { apiReportChatSource } from '@/features/reports/chat/data-source/api';
import { createMockReportChatSource } from '@/features/reports/chat/data-source/mock';
import { buildMessages } from '@/features/reports/chat/messages';
import { buildSession, buildTurn } from '@tests/factories';
import { renderWithRouterContext } from '@tests/render';
import { mockReporting } from '@tests/reports';

import { AssistantMessage } from './assistant-message';

/** Draws the assistant half of a turn the way the message list does. */
const renderTurn = (
  turn: ApiTurn,
  turns = [turn],
  steps: Record<number, string[]> = {},
  kinds: Record<number, string[]> = {}
) => {
  const handlers = { onSuggest: vi.fn(), onAnswer: vi.fn(), onRetry: vi.fn() };

  const assistant = buildMessages({ turns, messages: [], steps, kinds }, new Set()).filter(
    (message) => message.id === `${turn.id}-assistant`
  )[0];

  renderWithRouterContext(
    <AssistantMessage message={assistant} turns={turns} isRunning={false} {...handlers} />
  );

  return handlers;
};

describe('AssistantMessage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    mockReporting();
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(() => setReportChatSource(apiReportChatSource));

  it('says how long Luna thought and shows only its words for a reply', () => {
    const turn = buildTurn({ kind: 'reply', reply: 'Hello there', thought_seconds: 3 });

    renderTurn(turn);

    expect(screen.getByText('Hello there')).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportModule.chat.thoughtFor', { seconds: 3 }))
    ).toBeInTheDocument();
  });

  it('folds the steps away behind the thought line', async () => {
    const turn = buildTurn({ kind: 'reply', report: null });

    renderTurn(turn, [turn], { [turn.id]: ['Running the query'] });

    expect(screen.queryByText('Running the query')).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', {
        name: akMT('reportModule.chat.thoughtFor', { seconds: turn.thought_seconds ?? 0 }),
      })
    );

    expect(screen.getByText('Running the query')).toBeInTheDocument();
  });

  it('shows the current step as shimmer text while running, and the steps it has done, which fold away', async () => {
    const turn = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
      kind: null,
      reply: null,
      report: null,
    });

    renderTurn(turn, [turn], { [turn.id]: ['Understanding your question', 'Looking up the data'] });

    expect(
      screen.getByText('Looking up the data', { selector: '[data-shimmer]' })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: akMT('reportModule.chat.stop') })
    ).not.toBeInTheDocument();

    const steps = () => document.querySelector('[data-test-progress-steps]');

    expect(await screen.findByText('Understanding your question')).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.hideSteps') })
    );

    expect(steps()).not.toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: akMT('reportModule.chat.showSteps') })
    );

    expect(steps()).toBeInTheDocument();
  });

  it('says it is working, with no skeleton, before the first step arrives', () => {
    renderTurn(
      buildTurn({
        status: ENUMS.AI_REPORTING_REQUEST_STATUS.PENDING,
        kind: null,
        reply: null,
        report: null,
      })
    );

    expect(
      screen.getByText(akMT('reportModule.chat.thinking'), { selector: '[data-shimmer]' })
    ).toBeInTheDocument();

    expect(document.querySelector('[data-test-report-pending]')).not.toBeInTheDocument();
  });

  it.each([
    ['reading_models', false],
    ['writing_query', false],
    ['running_query', true],
    ['checking', true],
    ['answering', true],
  ])('shows the report skeleton once the turn has reached the %s step: %s', (kind, shown) => {
    const turn = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING,
      kind: null,
      reply: null,
      report: null,
    });

    renderTurn(turn, [turn], { [turn.id]: ['A step'] }, { [turn.id]: [kind] });

    expect(Boolean(document.querySelector('[data-test-report-pending]'))).toBe(shown);
  });

  it('shows the report skeleton when the report has arrived but the turn has not finished', () => {
    renderTurn(buildTurn({ status: ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING, kind: 'report' }));

    expect(document.querySelector('[data-test-report-pending]')).toBeInTheDocument();
  });

  it.each(['reply', 'question', 'action', 'cancelled'] as const)(
    'never shows the report skeleton for a turn that ends as %s',
    (kind) => {
      const turn = buildTurn({
        kind,
        report: null,
        questions: kind === 'question' ? [] : null,
        action: kind === 'action' ? { name: 'save' } : null,
      });

      renderTurn(
        turn,
        [turn],
        { [turn.id]: ['Running the query'] },
        { [turn.id]: ['running_query'] }
      );

      expect(document.querySelector('[data-test-report-pending]')).not.toBeInTheDocument();
      expect(document.querySelector('[data-test-assistant-skeleton]')).not.toBeInTheDocument();
    }
  );

  it('stops shimmering once Luna has answered', () => {
    renderTurn(buildTurn({ kind: 'reply', thought_seconds: 4 }));

    expect(screen.getByText(akMT('reportModule.chat.thoughtFor', { seconds: 4 }))).toHaveAttribute(
      'data-shimmer',
      'false'
    );
  });

  it('shows a stopped turn as text only', () => {
    renderTurn(buildTurn({ kind: 'cancelled', reply: null, report: null }));

    expect(screen.getByText(akMT('reportModule.chat.stopped'))).toBeInTheDocument();
  });

  it('shows a failure with a way to try again', async () => {
    const turn = buildTurn({
      status: ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED,
      error: true,
      error_message: 'No data',
      kind: null,
      report: null,
    });

    const { onRetry } = renderTurn(turn);

    expect(screen.getByRole('alert')).toHaveTextContent('No data');
    await userEvent.click(screen.getByRole('button', { name: akMT('reportModule.chat.retry') }));
    expect(onRetry).toHaveBeenCalledWith(turn);
  });

  it('shows the questions and sends the answers', async () => {
    const turn = buildTurn({ kind: 'question', questions: MOCK_QUESTION_CALLS, report: null });
    const { onAnswer } = renderTurn(turn);

    await userEvent.click(screen.getByRole('radio', { name: /All apps/ }));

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

    expect(onAnswer).toHaveBeenCalledWith(
      { 'call-1': { Apps: { selected: ['All apps'] }, Severity: { selected: ['High'] } } },
      'Apps: All apps. Severity: High'
    );
  });

  it('offers the suggestions and sends the one chosen', async () => {
    setReportChatSource(createMockReportChatSource());
    const turn = buildTurn({ kind: 'report', suggestions: ['Only Android apps'] });
    const { onSuggest } = renderTurn(turn);

    await userEvent.click(screen.getByRole('button', { name: 'Only Android apps' }));

    expect(onSuggest).toHaveBeenCalledWith('Only Android apps');
  });

  it('marks emailing on a schedule as coming soon', () => {
    renderTurn(
      buildTurn({
        kind: 'action',
        action: { name: 'schedule_email', every_days: 10 },
        report: null,
      })
    );

    expect(
      screen.getByText(akMT('reportModule.chat.action.scheduleBody', { count: 10 }))
    ).toBeInTheDocument();

    expect(screen.getByText(akMT('reportModule.chat.action.comingSoon'))).toBeInTheDocument();
  });

  it('says there is no report to act on when a save is asked for first', () => {
    renderTurn(buildTurn({ kind: 'action', action: { name: 'save' }, report: null }));

    expect(screen.getByText(akMT('reportModule.chat.action.noReportTitle'))).toBeInTheDocument();
  });

  it('opens the save drawer on the report the action names', async () => {
    const source = createMockReportChatSource();
    setReportChatSource(source);
    const { turn } = await source.start({ text: 'Show findings' });

    const reportTurn = buildTurn({
      id: turn.id,
      query: 'Show findings',
      report: {
        id: turn.id + 5000,
        title: MOCK_REPORT_TITLE,
        report_type: 'xlsx',
        row_count: 10,
        created_on: turn.created_on,
      },
    });

    const asked = buildTurn({
      id: turn.id + 1,
      kind: 'action',
      action: { name: 'save' },
      report: null,
    });

    renderTurn(asked, [reportTurn, asked]);

    const save = await screen.findByRole('button', {
      name: akMT('reportModule.savedReports.saveReport'),
    });

    /* The button waits for the report's first page, which a slow run has not read when it first shows. */
    await waitFor(() => expect(save).toBeEnabled(), { timeout: 10000 });
    await userEvent.click(save);

    expect(
      await screen.findByDisplayValue(MOCK_REPORT_TITLE, undefined, { timeout: 10000 })
    ).toBeInTheDocument();
  }, 25000);
});
