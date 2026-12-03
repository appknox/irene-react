import type { ApiQuestionCall, ApiReportAnswers } from '@irene/api/services/conversation';

/** What the reader has chosen for one question. */
export interface Choice {
  selected: string[];
  other: boolean;
  custom: string;
}

export const EMPTY_CHOICE: Choice = { selected: [], other: false, custom: '' };

/** The longest free-text answer, as long as a message. */
export const CUSTOM_ANSWER_MAX_LENGTH = 400;

/** Where a choice is kept: a call's questions are told apart by their header. */
export const choiceKey = (callId: string, header: string) => `${callId}::${header}`;

/** Whether a question has an answer: an option, or words of the reader's own. */
export const isAnswered = (choice: Choice) =>
  choice.selected.length > 0 || (choice.other && choice.custom.trim() !== '');

/** One question's answer as the API takes it. */
const answerOf = (choice: Choice) => {
  const custom = choice.other ? choice.custom.trim() : '';

  return {
    ...(choice.selected.length > 0 ? { selected: choice.selected } : {}),
    ...(custom ? { custom_answer: custom } : {}),
  };
};

/**
 * What goes to Luna for the answers: for each call, the options chosen and the
 * free text. A call of one question answers with the answer itself; a call of
 * several answers by question header. Every call has to be answered.
 *
 * @param calls - The question calls Luna ended its turn on.
 * @param choices - What was chosen, by `choiceKey`.
 * @returns The answers.
 */
export function buildAnswers(
  calls: ApiQuestionCall[],
  choices: Record<string, Choice>
): ApiReportAnswers {
  return Object.fromEntries(
    calls.map((call) => {
      const answered = call.questions.map(
        (question) =>
          [
            question.header,
            answerOf(choices[choiceKey(call.id, question.header)] ?? EMPTY_CHOICE),
          ] as const
      );

      return [call.id, call.questions.length === 1 ? answered[0][1] : Object.fromEntries(answered)];
    })
  );
}

/**
 * The answers in words, which is what the reader's message says: "Apps:
 * Android only. Severity: High, Low".
 *
 * @param calls - The question calls asked.
 * @param choices - What was chosen, by `choiceKey`.
 * @returns One sentence per answered question.
 */
export function describeAnswers(calls: ApiQuestionCall[], choices: Record<string, Choice>): string {
  return calls
    .flatMap((call) =>
      call.questions.map((question) => {
        const { selected = [], custom_answer: custom } = answerOf(
          choices[choiceKey(call.id, question.header)] ?? EMPTY_CHOICE
        );

        return `${question.header}: ${[...selected, ...(custom ? [custom] : [])].join(', ')}`;
      })
    )
    .join('. ');
}
