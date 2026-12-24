import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import type { ApiSavedReport } from '@irene/api/services/saved-report';

import { RenameInPlace } from '@/features/reports/components/rename-in-place';
import { ReportTitle } from '@/features/reports/components/report-view/report-title';

/**
 * A saved report's title with a pencil beside it that turns the title into a
 * field in place, as on the generated report and in the list. Enter or
 * leaving the field saves the name; Escape leaves it as it was. Luna's
 * refusals (taken, empty, too long) show under the field.
 *
 * @param props.report - The report to rename.
 */
export function RenameReport({ report }: Readonly<{ report: ApiSavedReport }>) {
  const [isRenaming, setIsRenaming] = useState(false);

  if (isRenaming) {
    return <RenameInPlace report={report} size="title" onDone={() => setIsRenaming(false)} />;
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <ReportTitle data-test-saved-report-name>{report.name}</ReportTitle>

      <AkIconButton
        size="small"
        aria-label={akMT('reportModule.savedReports.rename')}
        className="
          size-7 shrink-0 rounded-sm p-0 text-foreground-muted
          hover:bg-neutral-200 hover:text-foreground
          [&_svg]:size-3.75
        "
        onClick={() => setIsRenaming(true)}
        data-test-rename-report
      >
        <AkIcon name="lucide:pencil" />
      </AkIconButton>
    </div>
  );
}
