import {
  MOCK_QUESTION_CALLS,
  MOCK_REPORT_TITLE,
  MOCK_ROW_COUNT,
  MOCK_SUGGESTIONS,
  readMockAction,
  type MockReportScope,
} from '@tests/luna/fixtures';

import { ENUMS } from '@irene/enums';

import type {
  ApiQuestionCall,
  ApiTurn,
  ApiTurnAction,
  ApiTurnKind,
} from '@irene/api/services/conversation';

/** What a fake turn ends as, decided from the message when it starts. */
export interface FakeOutcome {
  kind: Exclude<ApiTurnKind, 'cancelled'> | null;
  reply: string | null;
  suggestions: string[];
  action: ApiTurnAction | null;
  questions: ApiQuestionCall[] | null;
  failure: string | null;
}

/** A turn the fake is playing. */
export interface FakeTurn {
  id: number;
  query: string;
  outcome: FakeOutcome;
  scope: MockReportScope;
  startedAt: number;
  durationMs: number;
  /** When the turn stopped, once it has. */
  endedAt: number | null;
  cancelled: boolean;
  reportId: number | null;
}

/** How long a turn runs before it reaches its outcome, by what it will be. */
const DURATION_MS = {
  report: 5500,
  question: 3000,
  action: 3000,
  reply: 3000,
  failed: 4000,
} as const;

const NO_OUTCOME: Omit<FakeOutcome, 'kind'> = {
  reply: null,
  suggestions: [],
  action: null,
  questions: null,
  failure: null,
};

const ACTION_REPLY = {
  save: () => 'I opened the save form for this report.',
  download: () => 'I opened the download options for this report.',
  schedule_email: (days?: number) => `I can email this report every ${days ?? 10} days.`,
  add_to_dashboard: () => 'I can add this report to a dashboard.',
} as const;

/** The reply a greeting gets. */
export const GREETING_REPLY =
  'I can build reports from your scan data: open findings by severity, scans per month, SBOM components and more. Describe one, or refine the report on screen.';

/**
 * Decides what a message turns into, from the words in it. The wording is the
 * scenario, so a test triggers each state by typing: "hello" is a reply,
 * "which apps" a question, "email this every 10 days" an action, "fail" an
 * error, and anything else a report.
 *
 * @param message - What was sent.
 * @param hasAnswers - Whether the message answers an earlier question.
 * @param hasReport - Whether the conversation already holds a report to act on.
 * @returns The outcome, which apps a report covers, and how long the turn runs.
 */
export function decideOutcome(message: string, hasAnswers: boolean, hasReport: boolean) {
  const text = message.toLowerCase();
  const action = hasReport ? readMockAction(message) : null;
  const scope: MockReportScope = /android/.test(text) ? 'android' : 'all';
  const turn = (outcome: FakeOutcome, duration: number) => ({ outcome, scope, duration });

  if (/\b(fail|error|broken)\b/.test(text)) {
    return turn(
      { ...NO_OUTCOME, kind: null, failure: 'Luna could not read the findings data just now.' },
      DURATION_MS.failed
    );
  }

  if (action) {
    const reply = ACTION_REPLY[action.name]('every_days' in action ? action.every_days : undefined);

    return turn({ ...NO_OUTCOME, kind: 'action', reply, action }, DURATION_MS.action);
  }

  if (!hasAnswers && /\b(which|ask me|clarify)\b/.test(text)) {
    const reply = 'A couple of details first, so the report shows what you need.';

    return turn(
      { ...NO_OUTCOME, kind: 'question', reply, questions: MOCK_QUESTION_CALLS },
      DURATION_MS.question
    );
  }

  if (/(?:^(?:hi|hello|hey|thanks|thank you|help)\b)|(?:what can you)/.test(text)) {
    return turn({ ...NO_OUTCOME, kind: 'reply', reply: GREETING_REPLY }, DURATION_MS.reply);
  }

  const reply =
    scope === 'android'
      ? 'Done. I filtered the report to the 4 Android apps. Everything else is unchanged.'
      : 'Here are the open findings by severity for your 10 apps, from the latest build of each app.';

  return turn(
    { ...NO_OUTCOME, kind: 'report', reply, suggestions: MOCK_SUGGESTIONS },
    DURATION_MS.report
  );
}

/** What a turn ended as: cancelled when it was stopped, its outcome's kind once done, nothing while it runs. */
const _turnKind = (turn: FakeTurn, done: boolean): ApiTurn['kind'] => {
  if (turn.cancelled) {
    return 'cancelled';
  }

  return done ? turn.outcome.kind : null;
};

/** A turn's status as the API reports it: failed or completed once it ends, pending for its first 400ms, then processing. */
const _turnStatus = (failed: boolean, ended: boolean, runningMs: number) => {
  if (failed) {
    return ENUMS.AI_REPORTING_REQUEST_STATUS.FAILED;
  }

  if (ended) {
    return ENUMS.AI_REPORTING_REQUEST_STATUS.COMPLETED;
  }

  return runningMs < 400
    ? ENUMS.AI_REPORTING_REQUEST_STATUS.PENDING
    : ENUMS.AI_REPORTING_REQUEST_STATUS.PROCESSING;
};

/** The report a finished turn built, or null when it built none. */
const _turnReport = (turn: FakeTurn): ApiTurn['report'] =>
  turn.reportId === null
    ? null
    : {
        id: turn.reportId,
        title: MOCK_REPORT_TITLE,
        report_type: 'xlsx',
        row_count: MOCK_ROW_COUNT[turn.scope],
        created_on: new Date(turn.endedAt ?? turn.startedAt).toISOString(),
      };

/**
 * A fake turn as the conversation endpoint lists it at a moment.
 *
 * @param turn - The turn.
 * @param now - The fake's clock reading.
 * @returns The turn as the API sends it.
 */
export function turnView(turn: FakeTurn, now: number): ApiTurn {
  const ended = turn.endedAt !== null;
  const done = ended && !turn.cancelled;
  const failed = ended && turn.outcome.failure !== null;
  const { outcome } = turn;

  return {
    id: turn.id,
    query: turn.query,
    kind: _turnKind(turn, done),
    reply: done ? outcome.reply : null,
    suggestions: done ? outcome.suggestions : [],
    action: done ? outcome.action : null,
    questions: done ? outcome.questions : null,
    thought_seconds:
      turn.endedAt === null ? null : Math.round((turn.endedAt - turn.startedAt) / 1000),
    status: _turnStatus(failed, ended, now - turn.startedAt),
    error: failed,
    error_message: failed ? outcome.failure : null,
    cancel_requested: turn.cancelled,
    report: done ? _turnReport(turn) : null,
    created_on: new Date(turn.startedAt).toISOString(),
    finished_on: turn.endedAt === null ? null : new Date(turn.endedAt).toISOString(),
  };
}
