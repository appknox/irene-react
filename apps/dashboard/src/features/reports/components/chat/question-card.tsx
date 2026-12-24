import { useRef, type KeyboardEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiQuestion } from '@irene/api/services/conversation';

import {
  CUSTOM_ANSWER_MAX_LENGTH,
  isAnswered,
  type Choice,
} from '@/features/reports/utils/chat/answers';

import { OptionRow } from './option-row';
import { QuestionPager } from './question-pager';

/** The options of the card's list, in the order they are drawn. */
const ROW_SELECTOR =
  '[data-test-option-row] [role="radio"], [data-test-option-row] [role="checkbox"]';

interface QuestionCardProps {
  question: ApiQuestion;
  choice: Choice;
  index: number;
  total: number;
  disabled: boolean;
  onChoose: (next: Partial<Choice>) => void;
  onPage: (index: number) => void;
  onSkip: () => void;
  onNext: () => void;
}

/** The option the keys 1 to 9 name, counted from 1, or null for any other key. */
const optionNumber = (event: KeyboardEvent) =>
  !event.metaKey && !event.ctrlKey && !event.altKey && /^[1-9]$/.test(event.key)
    ? Number(event.key)
    : null;

/**
 * One question and its answers, with the pager, and Skip and Next below. Next
 * reads Submit on the last question. The keyboard works as it does in a menu:
 * the arrows move between options, Space and Enter choose, 1 to 9 choose the
 * nth, and Cmd or Ctrl with Enter goes on.
 *
 * @param props.question - The question shown.
 * @param props.choice - What has been chosen for it.
 * @param props.index - Its place among the questions, from 0.
 * @param props.total - How many questions there are.
 * @param props.disabled - Whether a turn is running, when nothing can be sent.
 * @param props.onChoose - Changes the choice.
 * @param props.onPage - Moves to another question.
 * @param props.onSkip - Leaves the question unanswered and moves on.
 * @param props.onNext - Moves on, or sends the answers from the last question.
 */
export function QuestionCard({
  question,
  choice,
  index,
  total,
  disabled,
  onChoose,
  onPage,
  onSkip,
  onNext,
}: Readonly<QuestionCardProps>) {
  const list = useRef<HTMLDivElement>(null);
  const multi = question.multi_select;
  const isLast = index === total - 1;
  const answered = isAnswered(choice);

  const rows = () => Array.from(list.current?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? []);

  const toggleOption = (label: string) => {
    const { selected } = choice;

    if (multi) {
      onChoose({
        selected: selected.includes(label)
          ? selected.filter((item) => item !== label)
          : [...selected, label],
      });
    } else {
      onChoose({ selected: selected.includes(label) ? [] : [label], other: false });
    }
  };

  const toggleOther = () => {
    onChoose({ other: !choice.other, ...(multi ? {} : { selected: [] }) });
  };

  const toggleNth = (number: number) => {
    const option = question.options[number - 1];

    if (option) {
      toggleOption(option.label);
    } else if (number === question.options.length + 1) {
      toggleOther();
    }
  };

  const move = (step: number) => {
    const all = rows();
    const at = all.indexOf(document.activeElement as HTMLElement);

    all[Math.min(Math.max(at + step, 0), all.length - 1)]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const typing = event.target instanceof HTMLInputElement;
    const number = optionNumber(event);

    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();

      if (answered && !disabled) {
        onNext();
      }
    } else if (!typing && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      move(event.key === 'ArrowDown' ? 1 : -1);
    } else if (!typing && number && !disabled) {
      toggleNth(number);
    }
  };

  return (
    // The keys are for the card as a whole, so the card catches them as they bubble up from its controls and is presentational itself.
    <div
      role="presentation"
      className="overflow-hidden rounded-lg border border-border bg-background"
      onKeyDown={onKeyDown}
      data-test-question-form
    >
      <div
        className="
          flex items-center justify-between gap-3 border-b border-border bg-neutral-50 px-4 py-3
        "
      >
        <AkTypography tag="span" fontWeight="medium" data-test-question-text>
          {question.question}
        </AkTypography>

        <QuestionPager index={index} total={total} onChange={onPage} />
      </div>

      <div
        ref={list}
        role={multi ? 'group' : 'radiogroup'}
        aria-label={question.question}
        data-test-question-options
      >
        {question.options.map((option) => (
          <OptionRow
            key={option.label}
            label={option.label}
            description={option.description}
            checked={choice.selected.includes(option.label)}
            multi={multi}
            disabled={disabled}
            onToggle={() => toggleOption(option.label)}
          />
        ))}

        <OptionRow
          label={akMT('reportModule.chat.questions.other')}
          checked={choice.other}
          multi={multi}
          disabled={disabled}
          onToggle={toggleOther}
        >
          {choice.other && (
            <AkInput
              // The reader has just chosen to write their own, so the cursor belongs in the box.
              autoFocus
              value={choice.custom}
              maxLength={CUSTOM_ANSWER_MAX_LENGTH}
              disabled={disabled}
              aria-label={akMT('reportModule.chat.questions.otherLabel', {
                question: question.header,
              })}
              placeholder={akMT('reportModule.chat.questions.otherPlaceholder')}
              onChange={(event) => onChoose({ custom: event.target.value })}
            />
          )}
        </OptionRow>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border px-4 py-3">
        <AkButton
          variant="outlined"
          color="neutral"
          disabled={disabled}
          onClick={onSkip}
          data-test-skip-question
        >
          {akMT('reportModule.chat.questions.skip')}
        </AkButton>

        <AkButton
          disabled={!answered || disabled}
          onClick={onNext}
          rightIcon={
            <AkTypography tag="span" variant="body3" className="opacity-80">
              ⌘↵
            </AkTypography>
          }
          data-test-answer-questions
        >
          {isLast
            ? akMT('reportModule.chat.questions.submit')
            : akMT('reportModule.chat.questions.next')}
        </AkButton>
      </div>
    </div>
  );
}
