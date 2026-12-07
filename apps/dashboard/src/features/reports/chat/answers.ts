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

/** The choice made for a question, or none when the reader has not made one. */
const choiceOf = (choices: Record<string, Choice>, callId: string, header: string) =>
  choices[choiceKey(callId, header)] ?? EMPTY_CHOICE;

/**
 * What goes to Luna for the answers: for each call, the options chosen and the
 * free text. A call of one question answers with the answer itself; a call of
 * several answers by question header. Every call has to be answered, so a
 * question the reader skipped says so in words, and a call with every question
 * skipped is declined.
 *
 * @param calls - The question calls Luna ended its turn on.
 * @param choices - What was chosen, by `choiceKey`.
 * @param skippedAnswer - What a skipped question answers, in the reader's words.
 * @returns The answers.
 */
export function buildAnswers(
  calls: ApiQuestionCall[],
  choices: Record<string, Choice>,
  skippedAnswer: string
): ApiReportAnswers {
  return Object.fromEntries(
    calls.map((call) => {
      const picked = call.questions.map((question) => choiceOf(choices, call.id, question.header));

      if (picked.every((choice) => !isAnswered(choice))) {
        return [call.id, { cancelled: true as const }];
      }

      const answered = call.questions.map(
        (question, index) =>
          [
            question.header,
            isAnswered(picked[index]) ? answerOf(picked[index]) : { custom_answer: skippedAnswer },
          ] as const
      );

      return [call.id, call.questions.length === 1 ? answered[0][1] : Object.fromEntries(answered)];
    })
  );
}

/**
 * What the reader answered one question, in words: the options and their own
 * text, or the skipped label when they skipped it or declined its call.
 *
 * @param call - The call the question belongs to.
 * @param header - The question's header.
 * @param answers - The answers sent for the calls.
 * @param skipped - The skipped answer as sent, and the label that shows it.
 * @returns The answer in words, or null when the answers hold nothing for it.
 */
export function answerText(
  call: ApiQuestionCall,
  header: string,
  answers: ApiReportAnswers,
  skipped: { answer: string; label: string }
): string | null {
  const raw = answers[call.id] as Record<string, unknown> | undefined;

  if (!raw) {
    return null;
  }

  if (raw.cancelled === true) {
    return skipped.label;
  }

  const entry = (call.questions.length === 1 ? raw : raw[header]) as
    { selected?: string[]; custom_answer?: string } | undefined;

  if (!entry) {
    return null;
  }

  const custom = entry.custom_answer === skipped.answer ? skipped.label : entry.custom_answer;
  const words = [...(entry.selected ?? []), ...(custom ? [custom] : [])];

  return words.length > 0 ? words.join(', ') : skipped.label;
}

/**
 * The answers in words, which is what the reader's message says: "Apps:
 * Android only. Severity: High, Low". A skipped question reads as skipped.
 *
 * @param calls - The question calls asked.
 * @param choices - What was chosen, by `choiceKey`.
 * @param skippedLabel - What a skipped question reads.
 * @returns One sentence per question.
 */
export function describeAnswers(
  calls: ApiQuestionCall[],
  choices: Record<string, Choice>,
  skippedLabel: string
): string {
  return calls
    .flatMap((call) =>
      call.questions.map((question) => {
        const choice = choiceOf(choices, call.id, question.header);
        const { selected = [], custom_answer: custom } = answerOf(choice);

        const words = isAnswered(choice)
          ? [...selected, ...(custom ? [custom] : [])].join(', ')
          : skippedLabel;

        return `${question.header}: ${words}`;
      })
    )
    .join('. ');
}
