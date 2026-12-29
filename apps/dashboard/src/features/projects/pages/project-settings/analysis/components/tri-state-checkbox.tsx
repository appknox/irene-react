import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

interface TriStateCheckboxProps {
  label: string;
  title: string;
  checked: boolean;
  isOverridden: boolean;
  isSaving: boolean;
  onToggle: (checked: boolean) => void;
  onReset: () => void;
}

/**
 * A box whose answer is either this profile's own or the organization's.
 *
 * An answer the profile set itself is outlined and carries the control that
 * hands it back to the organization. An inherited answer is drawn plainly,
 * because there is nothing of its own to clear.
 *
 * @param props.label - What the box sets.
 * @param props.title - The long form of the label, shown on hover.
 * @param props.checked - Whether the box is ticked.
 * @param props.isOverridden - Whether this profile set the answer rather than inheriting it.
 * @param props.isSaving - Whether an answer is on its way to the server.
 * @param props.onToggle - Sets the answer on this profile.
 * @param props.onReset - Hands the answer back to the organization.
 */
export function TriStateCheckbox({
  label,
  title,
  checked,
  isOverridden,
  isSaving,
  onToggle,
  onReset,
}: Readonly<TriStateCheckboxProps>) {
  return (
    <div className="relative w-40" data-test-regulatory-preference={label}>
      <div
        className={cn(
          'flex items-center',
          isOverridden && 'relative my-1 rounded-sm border border-success bg-success-surface'
        )}
      >
        <label className="flex items-center gap-1.5" title={title}>
          <AkCheckbox
            checked={checked}
            disabled={isSaving}
            onCheckedChange={(next) => onToggle(next === true)}
            data-test-regulatory-preference-input={label}
          />

          <AkTypography tag="span">{label}</AkTypography>
        </label>

        {isSaving && <AkSpinner className="ml-1 size-3.5" />}

        {isOverridden && (
          <div className="absolute top-0 right-0 translate-x-1/2 translate-y-[-47%]">
            <AkTooltip arrow title={akMT('resetToDefault')}>
              <AkIconButton
                size="small"
                onClick={onReset}
                aria-label={akMT('resetToDefault')}
                data-test-regulatory-preference-reset={label}
              >
                <AkIcon
                  name="material-symbols:cancel"
                  className="size-4 rounded-full bg-white text-foreground"
                />
              </AkIconButton>
            </AkTooltip>
          </div>
        )}
      </div>
    </div>
  );
}
