import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';

interface QuestionPagerProps {
  /** The question shown, from 0. */
  index: number;
  total: number;
  onChange: (index: number) => void;
}

/**
 * Where the reader is among the questions, "‹ 1 of 4 ›", with an arrow each way.
 * There is nothing to page through with one question, so it shows nothing.
 *
 * @param props.index - The question shown, from 0.
 * @param props.total - How many questions there are.
 * @param props.onChange - Moves to another question.
 */
export function QuestionPager({ index, total, onChange }: Readonly<QuestionPagerProps>) {
  if (total < 2) {
    return null;
  }

  return (
    <div className="flex shrink-0 items-center gap-1" data-test-question-pager>
      <AkIconButton
        size="small"
        aria-label={akMT('reportModule.chat.questions.previousQuestion')}
        disabled={index === 0}
        onClick={() => onChange(index - 1)}
        data-test-question-previous
      >
        <AkIcon name="material-symbols:chevron-left" />
      </AkIconButton>

      <AkTypography tag="span" variant="body2" color="textSecondary" className="tabular-nums">
        {akMT('reportModule.chat.questions.position', { current: index + 1, total })}
      </AkTypography>

      <AkIconButton
        size="small"
        aria-label={akMT('reportModule.chat.questions.nextQuestion')}
        disabled={index === total - 1}
        onClick={() => onChange(index + 1)}
        data-test-question-forward
      >
        <AkIcon name="material-symbols:chevron-right" />
      </AkIconButton>
    </div>
  );
}
