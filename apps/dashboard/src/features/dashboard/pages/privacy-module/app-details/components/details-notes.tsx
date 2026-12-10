import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import type { PrivacyNote } from '../notes';

interface DetailsNotesProps {
  notes: PrivacyNote[];
  onDismiss: () => void;
}

/**
 * What the reader is told about these findings before reading them.
 *
 * It sits above the screen rather than inside it, because it qualifies
 * everything below: findings that answer settings that have since changed, or
 * that cover only part of the app.
 *
 * @param props.notes - What to say, in the order it is said.
 * @param props.onDismiss - Takes the banner down for this visit.
 */
export function DetailsNotes({ notes, onDismiss }: Readonly<DetailsNotesProps>) {
  if (notes.length === 0) {
    return null;
  }

  return (
    <aside
      className="flex items-start justify-between gap-3 bg-background-subtle px-4 py-2"
      data-test-privacy-notes
    >
      <div className="flex flex-col gap-1">
        {notes.map((note) => (
          <div key={note.id} className="flex items-center gap-2" data-test-privacy-note>
            <AkIcon name={note.icon} className={cn('size-4.5 shrink-0', note.className)} />

            <AkTypography variant="body2">{note.message}</AkTypography>
          </div>
        ))}
      </div>

      <AkIconButton
        size="small"
        onClick={onDismiss}
        aria-label={String(akMT('close'))}
        data-test-privacy-notes-dismiss
      >
        <AkIcon name="material-symbols:close" className="size-4" />
      </AkIconButton>
    </aside>
  );
}
