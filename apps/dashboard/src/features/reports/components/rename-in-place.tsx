import { useMutation, useQueryClient } from '@tanstack/react-query';

import { SavedReportService, type ApiSavedReportSummary } from '@irene/api/services/saved-report';
import { savedReportKeys } from '@/features/reports/queries/saved-reports';

import { RenameField } from './rename-field';

interface RenameInPlaceProps {
  report: Pick<ApiSavedReportSummary, 'id' | 'name'>;
  /** Closes the field: the name was kept, left as it was, or the rename was cancelled. */
  onDone: () => void;
  /** A row of the saved reports list, or the report's title at the top of its page. */
  size?: 'row' | 'title';
}

/**
 * A saved report's name as a field in place, opened from Rename: in its row of
 * the list, or over the title on the report's own page. A new name is saved to
 * Luna, and the report's detail and the list are brought up to date before the
 * field closes; a name Luna refuses keeps it open with the reason.
 *
 * @param props.report - The report being renamed.
 * @param props.onDone - Closes the field.
 * @param props.size - Where the field sits, which sets its size.
 */
export function RenameInPlace({ report, onDone, size = 'row' }: Readonly<RenameInPlaceProps>) {
  const queryClient = useQueryClient();

  const rename = useMutation({
    mutationFn: (name: string) => SavedReportService.updateSavedReport(report.id, { name }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(savedReportKeys.detail(report.id), updated);
      await queryClient.invalidateQueries({ queryKey: savedReportKeys.lists() });
      onDone();
    },
  });

  return (
    <RenameField
      currentName={report.name}
      size={size}
      onRename={(name) => rename.mutateAsync(name)}
      onClose={onDone}
    />
  );
}
