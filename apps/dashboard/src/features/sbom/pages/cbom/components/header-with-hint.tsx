import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';

interface HeaderWithHintProps {
  label: string;
  hint: string;
}

/**
 * A column's name, with an icon that explains the column.
 *
 * The icon is a button, so the explanation is reached from the keyboard as well.
 *
 * @param props.label - What the column is called.
 * @param props.hint - What the column means.
 */
export function HeaderWithHint({ label, hint }: Readonly<HeaderWithHintProps>) {
  return (
    <span className="inline-flex items-center gap-1.75 font-semibold whitespace-nowrap">
      {label}

      <AkTooltip title={hint} side="bottom" arrow className="max-w-70 whitespace-normal">
        <button
          type="button"
          aria-label={hint}
          className="inline-flex cursor-help items-center text-foreground-muted"
        >
          <AkIcon name="lucide:info" className="size-4" />
        </button>
      </AkTooltip>
    </span>
  );
}
