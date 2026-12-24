import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';

import { RenameField } from '@/features/reports/components/rename-field';

import { ReportTitle } from './report-title';

interface EditableTitleProps {
  value: string;
  onRename: (name: string) => void;
}

/**
 * A generated report's title with a pencil beside it that turns the title into
 * the shared rename field in place. A valid new name is kept on this page
 * only; Escape or the same name leaves the title as it was, and a name the
 * report-name schema refuses keeps the field open with the reason.
 *
 * @param props.value - The title shown.
 * @param props.onRename - Receives the new name, trimmed.
 */
export function EditableTitle({ value, onRename }: Readonly<EditableTitleProps>) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <RenameField
        currentName={value}
        size="title"
        onRename={(name) => {
          setIsEditing(false);
          onRename(name);

          return Promise.resolve();
        }}
        onClose={() => setIsEditing(false)}
      />
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <ReportTitle data-test-report-title>{value}</ReportTitle>

      <AkIconButton
        aria-label={akMT('reportModule.savedReports.rename')}
        className="
          size-6.5 rounded-sm p-0 text-foreground-muted
          hover:bg-neutral-200 hover:text-foreground
          [&_svg]:size-3.5
        "
        onClick={() => setIsEditing(true)}
        data-test-rename-report
      >
        <AkIcon name="lucide:pencil" />
      </AkIconButton>
    </div>
  );
}
