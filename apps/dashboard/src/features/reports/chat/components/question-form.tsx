import { useState, type FormEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import type {
  ApiQuestion,
  ApiQuestionCall,
  ApiReportAnswers,
} from '@irene/api/services/conversation';

import {
  buildAnswers,
  choiceKey,
  CUSTOM_ANSWER_MAX_LENGTH,
  describeAnswers,
  EMPTY_CHOICE,
  isAnswered,
  type Choice,
} from '@/features/reports/chat/answers';

interface OptionChipProps {
  label: string;
  description?: string;
  checked: boolean;
  multi: boolean;
  onToggle: () => void;
}

/** One answer to pick: a radio in a single-choice question, a checkbox in a multiple-choice one. */
function OptionChip({ label, description, checked, multi, onToggle }: Readonly<OptionChipProps>) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={checked}
      className={cn(
        `
          flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-left
          focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none
        `,
        checked
          ? 'border-primary bg-primary/5'
          : 'border-border-strong bg-background hover:bg-hover-light'
      )}
      onClick={onToggle}
    >
      {checked && <AkIcon name="material-symbols:check" className="text-primary" />}

      <span className="flex flex-col">
        <AkTypography tag="span" variant="body2">
          {label}
        </AkTypography>

        {description && (
          <AkTypography
            tag="span"
            variant="body3"
            color="textSecondary"
            className="mt-0.5 leading-snug"
          >
            {description}
          </AkTypography>
        )}
      </span>
    </button>
  );
}

interface QuestionFormProps {
  calls: ApiQuestionCall[];
  answered: boolean;
  disabled: boolean;
  /** Receives the answers, and the reader's message that says them in words. */
  onSubmit: (answers: ApiReportAnswers, text: string) => void;
}

/**
 * What Luna needs to know before it builds the report: a group of choices per
 * question, with several allowed where the question says so, and an "Other"
 * with words of the reader's own. Continue sends the answers.
 *
 * Once a later message has followed, the questions are history, shown as a
 * line rather than a form.
 *
 * @param props.calls - The question calls Luna ended its turn on.
 * @param props.answered - Whether the conversation has moved on from them.
 * @param props.disabled - Whether a turn is running, when nothing can be sent.
 * @param props.onSubmit - Sends the answers and their wording.
 */
export function QuestionForm({ calls, answered, disabled, onSubmit }: Readonly<QuestionFormProps>) {
  const [choices, setChoices] = useState<Record<string, Choice>>({});

  const items = calls.flatMap((call) =>
    call.questions.map((question) => ({ key: choiceKey(call.id, question.header), question }))
  );

  const choiceOf = (key: string) => choices[key] ?? EMPTY_CHOICE;

  const update = (key: string, next: Partial<Choice>) =>
    setChoices({ ...choices, [key]: { ...choiceOf(key), ...next } });

  const complete = items.every(({ key }) => isAnswered(choiceOf(key)));

  if (answered) {
    return (
      <AkTypography
        variant="body2"
        color="textSecondary"
        className="flex items-center gap-1.5"
        data-test-questions-answered
      >
        <AkIcon name="material-symbols:check-circle" className="text-success" />

        {akMT('reportModule.chat.questions.answered', {
          headers: items.map(({ question }) => question.header).join(', '),
        })}
      </AkTypography>
    );
  }

  const toggle = (key: string, question: ApiQuestion, label: string) => {
    const { selected } = choiceOf(key);

    if (question.multi_select) {
      update(key, {
        selected: selected.includes(label)
          ? selected.filter((item) => item !== label)
          : [...selected, label],
      });
    } else {
      update(key, { selected: selected.includes(label) ? [] : [label], other: false });
    }
  };

  const toggleOther = (key: string, question: ApiQuestion) => {
    update(key, {
      other: !choiceOf(key).other,
      ...(question.multi_select ? {} : { selected: [] }),
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (complete && !disabled) {
      onSubmit(buildAnswers(calls, choices), describeAnswers(calls, choices));
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4"
      data-test-question-form
    >
      {items.map(({ key, question }) => {
        const choice = choiceOf(key);

        return (
          <fieldset key={key} className="flex flex-col gap-2">
            <legend className="mb-2 flex flex-col gap-0.5">
              <AkTypography tag="span" variant="body3" color="textSecondary" className="uppercase">
                {question.header}
              </AkTypography>

              <AkTypography tag="span" fontWeight="medium">
                {question.question}
              </AkTypography>
            </legend>

            <div
              role={question.multi_select ? 'group' : 'radiogroup'}
              aria-label={question.question}
              className="flex flex-wrap gap-2"
            >
              {question.options.map((option) => (
                <OptionChip
                  key={option.label}
                  label={option.label}
                  description={option.description}
                  checked={choice.selected.includes(option.label)}
                  multi={question.multi_select}
                  onToggle={() => toggle(key, question, option.label)}
                />
              ))}

              <OptionChip
                label={akMT('reportModule.chat.questions.other')}
                checked={choice.other}
                multi={question.multi_select}
                onToggle={() => toggleOther(key, question)}
              />
            </div>

            {choice.other && (
              <AkInput
                value={choice.custom}
                maxLength={CUSTOM_ANSWER_MAX_LENGTH}
                aria-label={akMT('reportModule.chat.questions.otherLabel', {
                  question: question.header,
                })}
                placeholder={akMT('reportModule.chat.questions.otherPlaceholder')}
                className="max-w-100"
                onChange={(event) => update(key, { custom: event.target.value })}
              />
            )}
          </fieldset>
        );
      })}

      <div className="flex items-center gap-3">
        <AkButton type="submit" disabled={!complete || disabled} data-test-answer-questions>
          {akMT('reportModule.chat.questions.continue')}
        </AkButton>

        <AkTypography variant="body2" color="textSecondary">
          {akMT('reportModule.chat.questions.hint')}
        </AkTypography>
      </div>
    </form>
  );
}
