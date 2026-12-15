import { useRef, useState, type KeyboardEvent } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import { REPORT_NAME_MAX_LENGTH } from '@/features/reports/schemas/report-name';

import { REPORT_TITLE_CLASS } from './header-styles';

interface EditableTitleProps {
  value: string;
  onRename: (name: string) => void;
}

/**
 * A report's title with a pencil beside it that turns the title into a field
 * in place. Enter or leaving the field keeps the new name; Escape, an empty
 * name or the same name leaves the title as it was.
 *
 * @param props.value - The title shown.
 * @param props.onRename - Receives the new name, trimmed.
 */
export function EditableTitle({ value, onRename }: Readonly<EditableTitleProps>) {
  const [isEditing, setIsEditing] = useState(false);
  /* Escape closes the field; the blur that follows must not keep what was typed. */
  const isDone = useRef(false);

  const startEditing = () => {
    isDone.current = false;
    setIsEditing(true);
  };

  const finish = (name: string) => {
    if (isDone.current) {
      return;
    }

    isDone.current = true;
    setIsEditing(false);

    const trimmed = name.trim();

    if (trimmed && trimmed !== value) {
      onRename(trimmed);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      finish(event.currentTarget.value);
    } else if (event.key === 'Escape') {
      isDone.current = true;
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <input
        autoFocus
        defaultValue={value}
        maxLength={REPORT_NAME_MAX_LENGTH}
        aria-label={akMT('reportModule.savedReports.reportName')}
        className="
          -mx-1.5 w-full max-w-160 rounded-sm border border-primary bg-background px-1.5 text-3xl
          leading-8 font-bold text-foreground outline-none
        "
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={onKeyDown}
        onBlur={(event) => finish(event.currentTarget.value)}
        data-test-report-title-input
      />
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <AkTypography
        variant="h3"
        tag="h1"
        color="textPrimary"
        className={REPORT_TITLE_CLASS}
        data-test-report-title
      >
        {value}
      </AkTypography>

      <button
        type="button"
        aria-label={akMT('reportModule.savedReports.rename')}
        className="
          flex size-6.5 shrink-0 items-center justify-center rounded-sm text-foreground-muted
          hover:bg-neutral-200 hover:text-foreground
        "
        onClick={startEditing}
        data-test-rename-report
      >
        <AkIcon name="lucide:pencil" className="size-3.5" />
      </button>
    </div>
  );
}
