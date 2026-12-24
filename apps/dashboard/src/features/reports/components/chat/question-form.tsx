import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import type { ApiQuestionCall, ApiReportAnswers } from '@irene/api/services/conversation';

import {
  buildAnswers,
  choiceKey,
  describeAnswers,
  EMPTY_CHOICE,
  type Choice,
} from '@/features/reports/utils/chat/answers';

import { AnsweredQuestions } from './answered-questions';
import { QuestionCard } from './question-card';

interface QuestionFormProps {
  calls: ApiQuestionCall[];
  answered: boolean;
  /** What they were answered with, once answered; null when the reader wrote a message instead. */
  answers?: ApiReportAnswers | null;
  disabled: boolean;
  /** Receives the answers, and the reader's message that says them in words. */
  onSubmit: (answers: ApiReportAnswers, text: string) => void;
}

/**
 * What Luna needs to know before it builds the report, asked one question at a
 * time: a list of choices, with several allowed where the question says so,
 * and an "Other" with words of the reader's own. The reader pages through the
 * questions, may skip any, and sends the answers from the last.
 *
 * Once a later message has followed, the questions are history, shown with
 * their answers rather than as a card.
 *
 * @param props.calls - The question calls Luna ended its turn on.
 * @param props.answered - Whether the conversation has moved on from them.
 * @param props.answers - What they were answered with, once answered.
 * @param props.disabled - Whether a turn is running, when nothing can be sent.
 * @param props.onSubmit - Sends the answers and their wording.
 */
export function QuestionForm({
  calls,
  answered,
  answers,
  disabled,
  onSubmit,
}: Readonly<QuestionFormProps>) {
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [index, setIndex] = useState(0);

  const items = calls.flatMap((call) =>
    call.questions.map((question) => ({ key: choiceKey(call.id, question.header), question }))
  );

  if (answered) {
    return <AnsweredQuestions calls={calls} answers={answers ?? null} />;
  }

  const current = items[index];

  if (!current) {
    return null;
  }

  const { key, question } = current;

  const send = (final: Record<string, Choice>) => {
    if (!disabled) {
      onSubmit(
        buildAnswers(calls, final, akMT('reportModule.chat.questions.skippedAnswer')),
        describeAnswers(calls, final, akMT('reportModule.chat.questions.skipped'))
      );
    }
  };

  const advance = (final: Record<string, Choice>) => {
    if (index === items.length - 1) {
      send(final);
    } else {
      setIndex(index + 1);
    }
  };

  const choose = (next: Partial<Choice>) =>
    setChoices({ ...choices, [key]: { ...(choices[key] ?? EMPTY_CHOICE), ...next } });

  const skip = () => {
    const cleared = { ...choices, [key]: EMPTY_CHOICE };

    setChoices(cleared);
    advance(cleared);
  };

  return (
    // Keyed by question, so the "Other" box of one never carries over to the next.
    <QuestionCard
      key={key}
      question={question}
      choice={choices[key] ?? EMPTY_CHOICE}
      index={index}
      total={items.length}
      disabled={disabled}
      onChoose={choose}
      onPage={setIndex}
      onSkip={skip}
      onNext={() => advance(choices)}
    />
  );
}
