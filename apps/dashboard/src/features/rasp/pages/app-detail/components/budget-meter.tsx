import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

/** From this share of the budget a value is close to its limit, in percent. */
const CLOSE = 85;

/** How a share of the budget is judged: within it, close to its limit, or over it. */
function levelOf(share: number) {
  if (share > 100) {
    return 'over';
  }

  return share > CLOSE ? 'close' : 'within';
}

const FILL = { within: cn('bg-success'), close: cn('bg-warning'), over: cn('bg-error') };

/** Props for `BudgetMeter`. */
interface BudgetMeterProps {
  label: string;
  value: number;
  budget: number;
  text: string;
}

/**
 * A measured value against the most it should be: amber above 85% of the
 * budget and red above all of it, each also marked and said in words.
 *
 * @param props.label - What was measured.
 * @param props.value - What it measured.
 * @param props.budget - The most it should be, in the same unit.
 * @param props.text - The two as a sentence, e.g. "3.1 MB of 5 MB".
 */
export function BudgetMeter({ label, value, budget, text }: Readonly<BudgetMeterProps>) {
  const share = Math.max((value / budget) * 100, 0);
  const level = levelOf(share);

  return (
    <div className="flex flex-col gap-1.5" data-test-rasp-budget={level}>
      <span className="flex items-center justify-between gap-3">
        <AkTypography tag="span" variant="body2">
          {label}
        </AkTypography>

        <span className="flex items-center gap-1 text-sm">
          {level !== 'within' && <AkIcon name="material-symbols:warning" className="size-4" />}
          {text}
        </span>
      </span>

      <span
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(Math.round(share), 100)}
        aria-valuetext={level === 'within' ? text : `${text}. ${akMT(`rasp.apps.budget.${level}`)}`}
        className="block h-2 overflow-hidden rounded-full bg-divider"
      >
        <span
          className={cn('block h-full rounded-full', FILL[level])}
          style={{ width: `${Math.min(share, 100)}%` }}
        />
      </span>
    </div>
  );
}
