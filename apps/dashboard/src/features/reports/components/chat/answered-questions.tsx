import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiQuestionCall, ApiReportAnswers } from '@irene/api/services/conversation';

import { answerText } from '@/features/reports/utils/chat/answers';

interface AnsweredQuestionsProps {
  calls: ApiQuestionCall[];
  /** What the reader answered with; null when they wrote a message instead. */
  answers: ApiReportAnswers | null;
}

/**
 * Questions Luna asked that the conversation has moved on from: a line saying
 * how many were asked and how they were answered, which opens to each question
 * with its answer under it in muted text.
 *
 * @param props.calls - The question calls asked.
 * @param props.answers - The answers sent, or null when the reader replied in a message.
 */
export function AnsweredQuestions({ calls, answers }: Readonly<AnsweredQuestionsProps>) {
  const [open, setOpen] = useState(true);

  const skipped = {
    answer: akMT('reportModule.chat.questions.skippedAnswer'),
    label: akMT('reportModule.chat.questions.skipped'),
  };

  const repliedInChat = akMT('reportModule.chat.questions.repliedInChat');

  const items = calls.flatMap((call) =>
    call.questions.map((question) => ({
      key: `${call.id}::${question.header}`,
      question: question.question,
      answer: (answers && answerText(call, question.header, answers, skipped)) ?? repliedInChat,
    }))
  );

  return (
    <div className="flex flex-col gap-3" data-test-questions-answered>
      <AkButton
        variant="text"
        color="neutral"
        noPadding
        aria-expanded={open}
        className="
          h-auto w-fit gap-1.5 text-left font-normal
          hover:no-underline
          focus-visible:no-underline
        "
        onClick={() => setOpen(!open)}
      >
        <AkTypography tag="span" variant="body2" color="textSecondary">
          {akMT('reportModule.chat.questions.asked', { count: items.length })}
        </AkTypography>

        {!answers && (
          <AkTypography tag="span" variant="body2" color="textSecondary">
            {repliedInChat}
          </AkTypography>
        )}

        <AkIcon
          name={
            open ? 'material-symbols:keyboard-arrow-up' : 'material-symbols:keyboard-arrow-down'
          }
          className="size-[1em] text-foreground-muted"
        />
      </AkButton>

      {open && (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.key} className="flex flex-col gap-0.5" data-test-answered-question>
              <AkTypography tag="span" variant="body2">
                {item.question}
              </AkTypography>

              <AkTypography tag="span" variant="body2" color="textSecondary">
                {item.answer}
              </AkTypography>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
